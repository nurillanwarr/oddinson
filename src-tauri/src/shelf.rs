use crate::models::{ConvertResult, PaletteColor, ShelfItem, ShelfPreview, now_ms};
use arboard::Clipboard;
use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
use image::{codecs::jpeg::JpegEncoder, imageops::FilterType, GenericImageView, ImageFormat, RgbaImage};
use std::collections::HashMap;
use std::fs;
use std::io::Cursor;
use std::path::{Path, PathBuf};
use std::process::Command;
use tauri::{AppHandle, Manager};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

fn classify_extension(ext: &str) -> &'static str {
    match ext {
        "png" | "jpg" | "jpeg" | "webp" | "gif" | "bmp" | "ico" | "tiff" | "tif" => "image",
        "pdf" => "pdf",
        "doc" | "docx" | "txt" | "md" | "rtf" | "csv" | "xlsx" | "pptx" => "doc",
        "mp4" | "mov" | "webm" | "mkv" | "avi" => "video",
        "zip" | "rar" | "7z" | "tar" | "gz" => "archive",
        "ts" | "tsx" | "js" | "jsx" | "rs" | "py" | "dart" | "json" | "html" | "css" | "sql"
        | "toml" | "yaml" | "yml" => "code",
        _ => "other",
    }
}

fn generate_thumbnail_data_url(path: &Path) -> Option<(u32, u32, String)> {
    let img = image::open(path).ok()?;
    let (w, h) = img.dimensions();
    let thumb = img.resize(120, 120, FilterType::Triangle).to_rgb8();
    let mut buf = Cursor::new(Vec::new());
    let mut enc = JpegEncoder::new_with_quality(&mut buf, 75);
    enc.encode_image(&thumb).ok()?;
    let b64 = BASE64.encode(buf.into_inner());
    Some((w, h, format!("data:image/jpeg;base64,{b64}")))
}

pub fn build_shelf_item(path_str: &str) -> Option<ShelfItem> {
    let path = Path::new(path_str);
    if !path.exists() || !path.is_file() {
        return None;
    }

    let meta = fs::metadata(path).ok()?;
    let name = path.file_name()?.to_string_lossy().to_string();
    let extension = path
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    let kind = classify_extension(&extension).to_string();

    let (width, height, thumbnail_data_url) = if kind == "image" {
        match generate_thumbnail_data_url(path) {
            Some((w, h, url)) => (Some(w), Some(h), Some(url)),
            None => (None, None, None),
        }
    } else {
        (None, None, None)
    };

    let ts = now_ms();
    Some(ShelfItem {
        id: format!("shelf-{ts}-{}", meta.len()),
        name,
        path: path.to_string_lossy().to_string(),
        extension,
        kind,
        size_bytes: meta.len(),
        width,
        height,
        added_at: ts,
        thumbnail_data_url,
    })
}

pub fn hydrate_shelf_thumbnails(items: &mut Vec<ShelfItem>) {
    items.retain(|i| Path::new(&i.path).exists());
    for item in items.iter_mut() {
        if item.kind == "image" && item.thumbnail_data_url.is_none() {
            if let Some((w, h, url)) = generate_thumbnail_data_url(Path::new(&item.path)) {
                item.width = Some(w);
                item.height = Some(h);
                item.thumbnail_data_url = Some(url);
            }
        }
    }
}

pub fn capture_clipboard_to_file(app: &AppHandle) -> Result<String, String> {
    let mut cb = Clipboard::new().map_err(|e| format!("Clipboard unavailable: {e}"))?;

    // 1. Try image from clipboard (screenshots / browser Copy Image)
    if let Ok(img_data) = cb.get_image() {
        let dir = app
            .path()
            .app_data_dir()
            .map_err(|e| format!("Failed to resolve app data dir: {e}"))?
            .join("shelf-captures");
        fs::create_dir_all(&dir).map_err(|e| format!("Failed to create captures dir: {e}"))?;

        let rgba = RgbaImage::from_raw(
            img_data.width as u32,
            img_data.height as u32,
            img_data.bytes.into_owned(),
        )
        .ok_or_else(|| "Invalid clipboard image buffer".to_string())?;

        let filename = format!("capture-{}.png", now_ms());
        let out_path = dir.join(filename);
        rgba.save_with_format(&out_path, ImageFormat::Png)
            .map_err(|e| format!("Failed to save clipboard image: {e}"))?;

        return Ok(out_path.to_string_lossy().to_string());
    }

    // 2. Fallback: check if clipboard text is a local file path or web image URL
    if let Ok(text) = cb.get_text() {
        let cleaned = text.trim().trim_matches('"');
        if cleaned.starts_with("http://") || cleaned.starts_with("https://") {
            return download_image_url_to_file(app, cleaned);
        }
        let p = Path::new(cleaned);
        if p.exists() && p.is_file() {
            return Ok(p.to_string_lossy().to_string());
        }
    }

    Err("Clipboard tidak berisi gambar, URL gambar, atau path file lokal.".to_string())
}

pub fn download_image_url_to_file(app: &AppHandle, url: &str) -> Result<String, String> {
    let trimmed = url.trim();
    if !(trimmed.starts_with("http://") || trimmed.starts_with("https://")) {
        return Err("Hanya URL http/https yang didukung.".to_string());
    }
    if trimmed.contains('\0') || trimmed.contains('\n') || trimmed.contains('\r') {
        return Err("URL tidak valid.".to_string());
    }

    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?
        .join("shelf-captures");
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create captures dir: {e}"))?;

    // Infer extension from URL path if possible
    let url_no_query = trimmed.split('?').next().unwrap_or(trimmed).to_lowercase();
    let ext = if url_no_query.ends_with(".png") {
        "png"
    } else if url_no_query.ends_with(".webp") {
        "webp"
    } else if url_no_query.ends_with(".gif") {
        "gif"
    } else {
        "jpg"
    };

    let out_path = dir.join(format!("web-{}.{ext}", now_ms()));
    let escaped_url = trimmed.replace('\'', "''");
    let escaped_out = out_path.to_string_lossy().replace('\'', "''");

    let ps = format!(
        "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; \
         Invoke-WebRequest -Uri '{escaped_url}' -OutFile '{escaped_out}' \
         -Headers @{{ 'User-Agent' = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'; 'Referer' = 'https://www.pinterest.com/' }} \
         -UseBasicParsing -TimeoutSec 15"
    );

    let mut cmd = Command::new("powershell");
    cmd.args(["-NoProfile", "-NonInteractive", "-Command", &ps]);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let output = cmd
        .output()
        .map_err(|e| format!("Gagal mengunduh gambar: {e}"))?;

    if !output.status.success() || !out_path.exists() {
        let _ = fs::remove_file(&out_path);
        return Err("Gagal mengunduh gambar dari URL browser.".to_string());
    }

    let size = fs::metadata(&out_path).map(|m| m.len()).unwrap_or(0);
    if size == 0 {
        let _ = fs::remove_file(&out_path);
        return Err("File gambar yang diunduh kosong.".to_string());
    }

    Ok(out_path.to_string_lossy().to_string())
}

pub fn copy_files_to_windows_clipboard(paths: &[String]) -> Result<(), String> {
    if paths.is_empty() {
        return Err("Tidak ada file yang dipilih.".to_string());
    }

    let valid_paths: Vec<String> = paths
        .iter()
        .filter(|p| Path::new(p).exists())
        .map(|p| format!("'{}'", p.replace('\'', "''")))
        .collect();

    if valid_paths.is_empty() {
        return Err("File terpilih tidak ditemukan di disk.".to_string());
    }

    let ps_array = valid_paths.join(", ");
    let script = format!("Set-Clipboard -Path @({ps_array})");

    let mut cmd = Command::new("powershell");
    cmd.args(["-NoProfile", "-NonInteractive", "-Command", &script]);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let status = cmd
        .status()
        .map_err(|e| format!("Gagal menjalankan Set-Clipboard: {e}"))?;
    if !status.success() {
        return Err("Set-Clipboard gagal menyalin file.".to_string());
    }
    Ok(())
}

pub fn build_file_preview(path_str: &str) -> Result<ShelfPreview, String> {
    let path = Path::new(path_str);
    if !path.exists() {
        return Err("File tidak ditemukan.".to_string());
    }

    let meta = fs::metadata(path).map_err(|e| format!("Gagal membaca metadata: {e}"))?;
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_default();
    let ext = path
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    let kind = classify_extension(&ext).to_string();

    if kind == "image" {
        let img = image::open(path).map_err(|e| format!("Gagal membuka gambar: {e}"))?;
        let (w, h) = img.dimensions();
        let preview_img = if w > 1200 || h > 1200 {
            img.resize(1200, 1200, FilterType::Triangle)
        } else {
            img
        };
        let mut buf = Cursor::new(Vec::new());
        preview_img
            .write_to(&mut buf, ImageFormat::Png)
            .map_err(|e| format!("Gagal encode preview: {e}"))?;
        let data_url = format!("data:image/png;base64,{}", BASE64.encode(buf.into_inner()));
        return Ok(ShelfPreview {
            name,
            path: path_str.to_string(),
            kind,
            size_bytes: meta.len(),
            width: Some(w),
            height: Some(h),
            image_data_url: Some(data_url),
            text_content: None,
        });
    }

    if kind == "code" || matches!(ext.as_str(), "txt" | "md" | "csv" | "log") {
        let bytes = fs::read(path).map_err(|e| format!("Gagal membaca file teks: {e}"))?;
        let slice = if bytes.len() > 65_536 {
            &bytes[..65_536]
        } else {
            &bytes[..]
        };
        let text = String::from_utf8_lossy(slice).to_string();
        return Ok(ShelfPreview {
            name,
            path: path_str.to_string(),
            kind,
            size_bytes: meta.len(),
            width: None,
            height: None,
            image_data_url: None,
            text_content: Some(text),
        });
    }

    Ok(ShelfPreview {
        name,
        path: path_str.to_string(),
        kind,
        size_bytes: meta.len(),
        width: None,
        height: None,
        image_data_url: None,
        text_content: None,
    })
}

fn unique_output_path(parent: &Path, stem: &str, ext: &str) -> PathBuf {
    let first = parent.join(format!("{stem}.{ext}"));
    if !first.exists() {
        return first;
    }
    for idx in 1..1000 {
        let candidate = parent.join(format!("{stem}-{idx}.{ext}"));
        if !candidate.exists() {
            return candidate;
        }
    }
    parent.join(format!("{stem}-{}.{ext}", now_ms()))
}

fn write_jpeg_wrapped_pdf(out_path: &Path, jpeg_bytes: &[u8], width: u32, height: u32) -> Result<(), String> {
    // Scale cleanly to PDF points (72 DPI, max width 595 pt = A4 width)
    let max_w = 595.0_f64;
    let scale = if (width as f64) > max_w {
        max_w / (width as f64)
    } else {
        1.0
    };
    let page_w = (width as f64) * scale;
    let page_h = (height as f64) * scale;

    let content_stream = format!("q\n{page_w:.2} 0 0 {page_h:.2} 0 0 cm\n/Im0 Do\nQ\n");
    let mut pdf: Vec<u8> = Vec::new();
    let mut offsets: Vec<usize> = vec![0];

    pdf.extend_from_slice(b"%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

    // 1: Catalog
    offsets.push(pdf.len());
    pdf.extend_from_slice(b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    // 2: Pages
    offsets.push(pdf.len());
    pdf.extend_from_slice(b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

    // 3: Page
    offsets.push(pdf.len());
    pdf.extend_from_slice(
        format!(
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {page_w:.2} {page_h:.2}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"
        )
        .as_bytes(),
    );

    // 4: Image XObject (DCTDecode = JPEG)
    offsets.push(pdf.len());
    pdf.extend_from_slice(
        format!(
            "4 0 obj\n<< /Type /XObject /Subtype /Image /Width {width} /Height {height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length {} >>\nstream\n",
            jpeg_bytes.len()
        )
        .as_bytes(),
    );
    pdf.extend_from_slice(jpeg_bytes);
    pdf.extend_from_slice(b"\nendstream\nendobj\n");

    // 5: Content stream
    offsets.push(pdf.len());
    pdf.extend_from_slice(
        format!(
            "5 0 obj\n<< /Length {} >>\nstream\n{content_stream}endstream\nendobj\n",
            content_stream.len()
        )
        .as_bytes(),
    );

    let xref_offset = pdf.len();
    pdf.extend_from_slice(format!("xref\n0 {}\n", offsets.len()).as_bytes());
    pdf.extend_from_slice(b"0000000000 65535 f \n");
    for off in offsets.iter().skip(1) {
        pdf.extend_from_slice(format!("{off:010} 00000 n \n").as_bytes());
    }
    pdf.extend_from_slice(
        format!(
            "trailer\n<< /Size {} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n",
            offsets.len()
        )
        .as_bytes(),
    );

    fs::write(out_path, pdf).map_err(|e| format!("Gagal menulis PDF: {e}"))
}

pub fn convert_image_file(path_str: &str, target_format: &str) -> Result<String, String> {
    let src = Path::new(path_str);
    if !src.exists() {
        return Err("File sumber tidak ditemukan.".to_string());
    }
    let parent = src.parent().unwrap_or_else(|| Path::new("."));
    let stem = src
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| "converted".to_string());

    let fmt = target_format.trim().to_lowercase();
    let img = image::open(src).map_err(|e| format!("Gagal membaca gambar: {e}"))?;
    let (w, h) = img.dimensions();

    match fmt.as_str() {
        "png" => {
            let out = unique_output_path(parent, &stem, "png");
            img.save_with_format(&out, ImageFormat::Png)
                .map_err(|e| format!("Gagal convert ke PNG: {e}"))?;
            Ok(out.to_string_lossy().to_string())
        }
        "jpg" | "jpeg" => {
            let out = unique_output_path(parent, &stem, "jpg");
            let rgb = img.to_rgb8();
            let mut file = fs::File::create(&out).map_err(|e| format!("Gagal membuat JPG: {e}"))?;
            let mut enc = JpegEncoder::new_with_quality(&mut file, 88);
            enc.encode_image(&rgb)
                .map_err(|e| format!("Gagal encode JPG: {e}"))?;
            Ok(out.to_string_lossy().to_string())
        }
        "webp" => {
            let out = unique_output_path(parent, &stem, "webp");
            img.save_with_format(&out, ImageFormat::WebP)
                .map_err(|e| format!("Gagal convert ke WebP: {e}"))?;
            Ok(out.to_string_lossy().to_string())
        }
        "pdf" => {
            let out = unique_output_path(parent, &stem, "pdf");
            let rgb = img.to_rgb8();
            let mut buf = Cursor::new(Vec::new());
            let mut enc = JpegEncoder::new_with_quality(&mut buf, 90);
            enc.encode_image(&rgb)
                .map_err(|e| format!("Gagal encode gambar untuk PDF: {e}"))?;
            write_jpeg_wrapped_pdf(&out, &buf.into_inner(), w, h)?;
            Ok(out.to_string_lossy().to_string())
        }
        _ => Err(format!("Format target tidak didukung: {target_format}")),
    }
}

const TAILWIND_PALETTE: &[(&str, u8, u8, u8)] = &[
    ("slate-950", 2, 6, 23),
    ("slate-900", 15, 23, 42),
    ("slate-700", 51, 65, 85),
    ("slate-500", 100, 116, 139),
    ("slate-300", 203, 213, 225),
    ("slate-100", 241, 245, 249),
    ("white", 255, 255, 255),
    ("black", 0, 0, 0),
    ("red-500", 239, 68, 68),
    ("orange-500", 249, 115, 22),
    ("amber-500", 245, 158, 11),
    ("yellow-400", 250, 204, 21),
    ("lime-500", 132, 204, 22),
    ("emerald-500", 16, 185, 129),
    ("teal-500", 20, 184, 166),
    ("cyan-500", 6, 182, 212),
    ("sky-500", 14, 165, 233),
    ("blue-600", 37, 99, 235),
    ("indigo-500", 99, 102, 241),
    ("violet-500", 139, 92, 246),
    ("purple-500", 168, 85, 247),
    ("pink-500", 236, 72, 153),
    ("rose-500", 244, 63, 94),
];

fn nearest_tailwind_token(r: u8, g: u8, b: u8) -> String {
    let mut best = "slate-500";
    let mut best_dist = i64::MAX;
    for &(name, tr, tg, tb) in TAILWIND_PALETTE {
        let dr = r as i64 - tr as i64;
        let dg = g as i64 - tg as i64;
        let db = b as i64 - tb as i64;
        let dist = dr * dr + dg * dg + db * db;
        if dist < best_dist {
            best_dist = dist;
            best = name;
        }
    }
    best.to_string()
}

pub fn extract_palette(path_str: &str) -> Result<Vec<PaletteColor>, String> {
    let img = image::open(Path::new(path_str)).map_err(|e| format!("Gagal membuka gambar: {e}"))?;
    let small = img.resize(64, 64, FilterType::Triangle).to_rgba8();

    // Quantize to 5-bit per channel buckets
    let mut buckets: HashMap<(u8, u8, u8), (u64, u64, u64, u64)> = HashMap::new();
    for px in small.pixels() {
        if px[3] < 128 {
            continue;
        }
        let key = (px[0] >> 3, px[1] >> 3, px[2] >> 3);
        let entry = buckets.entry(key).or_insert((0, 0, 0, 0));
        entry.0 += px[0] as u64;
        entry.1 += px[1] as u64;
        entry.2 += px[2] as u64;
        entry.3 += 1;
    }

    let mut ranked: Vec<(u8, u8, u8, u64)> = buckets
        .into_values()
        .map(|(sr, sg, sb, c)| ((sr / c) as u8, (sg / c) as u8, (sb / c) as u8, c))
        .collect();
    ranked.sort_by(|a, b| b.3.cmp(&a.3));

    let mut chosen: Vec<(u8, u8, u8)> = Vec::new();
    for (r, g, b, _) in ranked {
        let too_close = chosen.iter().any(|&(cr, cg, cb)| {
            let dr = r as i32 - cr as i32;
            let dg = g as i32 - cg as i32;
            let db = b as i32 - cb as i32;
            (dr * dr + dg * dg + db * db) < 42 * 42
        });
        if !too_close {
            chosen.push((r, g, b));
            if chosen.len() == 6 {
                break;
            }
        }
    }

    Ok(chosen
        .into_iter()
        .map(|(r, g, b)| PaletteColor {
            hex: format!("#{r:02X}{g:02X}{b:02X}"),
            rgb: format!("rgb({r}, {g}, {b})"),
            tailwind: nearest_tailwind_token(r, g, b),
        })
        .collect())
}

pub fn run_windows_native_ocr(path_str: &str) -> Result<String, String> {
    let path = Path::new(path_str);
    if !path.exists() {
        return Err("File gambar tidak ditemukan.".to_string());
    }
    let abs_path = fs::canonicalize(path)
        .unwrap_or_else(|_| path.to_path_buf())
        .to_string_lossy()
        .trim_start_matches("\\\\?\\")
        .to_string();

    let escaped = abs_path.replace('\'', "''");
    let ps_script = format!(
        r#"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]

function Await-WinRT($WinRtTask, $ResultType) {{
    $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {{
        $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
    }})[0]
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(-1) | Out-Null
    return $netTask.Result
}}

$file = Await-WinRT ([Windows.Storage.StorageFile]::GetFileFromPathAsync('{escaped}')) ([Windows.Storage.StorageFile])
$stream = Await-WinRT ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await-WinRT ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await-WinRT ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $engine) {{
    Write-Error "Windows OCR language pack tidak tersedia."
    exit 1
}}
$result = Await-WinRT ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
Write-Output ($result.Lines | ForEach-Object {{ $_.Text }}) -join "`n"
"#
    );

    let mut cmd = Command::new("powershell");
    cmd.args(["-NoProfile", "-NonInteractive", "-Command", &ps_script]);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let output = cmd
        .output()
        .map_err(|e| format!("Gagal menjalankan Windows OCR: {e}"))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if stderr.is_empty() {
            "Windows OCR gagal memproses gambar.".to_string()
        } else {
            stderr
        });
    }

    let text = String::from_utf8_lossy(&output.stdout).trim().to_string();
    Ok(text)
}

pub fn make_convert_result(output_path: String, items: Vec<ShelfItem>) -> ConvertResult {
    ConvertResult { output_path, items }
}
