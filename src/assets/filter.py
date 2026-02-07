import pandas as pd
import os
# ─────────────────────────────────────────────
# KONFIGURASI — ubah sesuai path lokal Anda
# ─────────────────────────────────────────────
DRESSES_CSV  = "dresses_bd_processed_data.csv"
JEANS_CSV    = "jeans_bd_processed_data.csv"
IMAGES_FOLDER = "Images"          # folder berisi foto produk

OUTPUT_DRESSES = "dresses_filtered.csv"
OUTPUT_JEANS   = "jeans_filtered.csv"
# ─────────────────────────────────────────────


def load_and_trim(csv_path: str, n: int = 50) -> pd.DataFrame:
    """Baca CSV dan ambil n baris pertama (di luar header)."""
    # Gunakan parameter tambahan untuk handle CSV yang kompleks
    try:
        # Coba dengan engine Python yang lebih toleran
        df = pd.read_csv(
            csv_path,
            on_bad_lines='skip',      # Skip baris yang bermasalah
            engine='python',           # Engine Python lebih fleksibel
            encoding='utf-8',
            quoting=1                  # QUOTE_MINIMAL
        )
    except Exception as e:
        print(f"[WARNING] Gagal dengan engine python: {e}")
        print("[INFO] Mencoba dengan engine C dan error_bad_lines...")
        # Fallback ke engine C dengan skip bad lines
        df = pd.read_csv(
            csv_path,
            on_bad_lines='skip',
            encoding='utf-8'
        )
    
    print(f"[INFO] {csv_path} — total baris: {len(df)}, diambil: {min(n, len(df))}")
    return df.head(n)


def get_valid_product_ids(df_dresses: pd.DataFrame, df_jeans: pd.DataFrame) -> set:
    """
    Gabungkan semua product_id dari kedua DataFrame.
    product_id di CSV adalah hash panjang (contoh: b613d7b5dfe8...).
    Foto di folder biasanya bernama  <product_id>.jpg  atau  <product_id>_1.jpg  dst.
    Fungsi ini mengambil PREFIX (bagian sebelum underscore pertama atau seluruh nama)
    agar cocok dengan pola nama file di folder Images.
    """
    ids = set(df_dresses["product_id"].astype(str).str.strip()) | \
          set(df_jeans["product_id"].astype(str).str.strip())
    print(f"[INFO] Jumlah product_id unik yang dipertahankan: {len(ids)}")
    return ids


def is_image_file(filename: str) -> bool:
    """Cek apakah file adalah gambar berdasarkan ekatensi."""
    return filename.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp"))


def get_product_id_from_filename(filename: str) -> str:
    """
    Ekstrak product_id dari nama file.
    Contoh nama file:
        b613d7b5dfe86f3e...414683.jpg      → product_id = b613d7b5dfe86f3e...414683
        b613d7b5dfe86f3e...414683_1.jpg    → product_id = b613d7b5dfe86f3e...414683
        b613d7b5dfe86f3e...414683_2.jpg    → product_id = b613d7b5dfe86f3e...414683
    Logika: hilangkan ekatensi, lalu ambil bagian sebelum '_' terakhir
    JIKA bagian setelah '_' terakhir adalah angka (1, 2, 3 …).
    """
    name_no_ext = os.path.splitext(filename)[0]

    # Cek apakah ada suffix _<angka> di ujung
    if "_" in name_no_ext:
        parts = name_no_ext.rsplit("_", 1)          # split dari kanan, 1 kali
        if parts[1].isdigit():
            return parts[0]                          # buang suffix angka

    return name_no_ext                               # kembalikan seluruh nama


def clean_images(images_folder: str, valid_ids: set):
    """
    Hapus foto di folder yang product_id-nya TIDAK ada di valid_ids.
    Foto yang cocok → dibiarkan.
    """
    if not os.path.isdir(images_folder):
        print(f"[ERROR] Folder '{images_folder}' tidak ditemukan. Periksa path.")
        return

    kept   = 0
    deleted = 0

    for filename in os.listdir(images_folder):
        filepath = os.path.join(images_folder, filename)

        # Lewati sub-folder atau file bukan gambar
        if not os.path.isfile(filepath) or not is_image_file(filename):
            continue

        pid = get_product_id_from_filename(filename)

        if pid in valid_ids:
            kept += 1
        else:
            os.remove(filepath)
            deleted += 1
            print(f"  [HAPUS] {filename}")

    print(f"\n[HASIL] Foto dipertahankan: {kept} | Foto dihapus: {deleted}")


# ─────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────
if __name__ == "__main__":

    # 1. Ambil 50 baris pertama dari masing-masing CSV
    df_dresses = load_and_trim(DRESSES_CSV, 50)
    df_jeans   = load_and_trim(JEANS_CSV,   50)

    # 2. Simpan CSV yang sudah di-filter
    df_dresses.to_csv(OUTPUT_DRESSES, index=False)
    df_jeans.to_csv(OUTPUT_JEANS,     index=False)
    print(f"\n[SIMPAN] {OUTPUT_DRESSES} & {OUTPUT_JEANS} berhasil dibuat.\n")

    # 3. Kumpulkan product_id yang valid
    valid_ids = get_valid_product_ids(df_dresses, df_jeans)

    # 4. Hapus foto yang tidak termasuk dalam valid_ids
    clean_images(IMAGES_FOLDER, valid_ids)

    print("\n✅ Selesai!")