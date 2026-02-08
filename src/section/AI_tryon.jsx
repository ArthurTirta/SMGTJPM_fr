import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Navbar from './Navbar';

const API_BASE = 'http://localhost:8000/api/v1';
const TRYON_URL = `${API_BASE}/ai/tryon`;

/** URL untuk tampil gambar: jika key sudah URL penuh pakai langsung, else lewat proxy. */
function imageUrlForKey(key) {
  if (!key || !key.trim()) return null;
  const k = key.trim();
  if (k.startsWith('http://') || k.startsWith('https://')) return k;
  return `${API_BASE}/products/image/${encodeURIComponent(k)}`;
}

/** Key gambar produk dari objek product (MinIO) */
function getProductImageKey(product) {
  if (product?.images_minio?.[0]) return product.images_minio[0];
  if (product?.feature_image_s3) return product.feature_image_s3;
  return null;
}

export default function AI_tryon() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const productFromState = location.state?.product ?? null;

  const [product, setProduct] = useState(productFromState);
  const [loadingProduct, setLoadingProduct] = useState(!productFromState);
  const [productError, setProductError] = useState(null);

  const [userFile, setUserFile] = useState(null);
  const [userPreview, setUserPreview] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const userPreviewRef = useRef(null);

  const productImageKey = product ? getProductImageKey(product) : null;
  const productImageUrl = productImageKey ? imageUrlForKey(productImageKey) : null;

  useEffect(() => {
    return () => {
      if (userPreviewRef.current) URL.revokeObjectURL(userPreviewRef.current);
    };
  }, []);

  // Fetch product if not passed via state
  useEffect(() => {
    if (productFromState) {
      setProduct(productFromState);
      setLoadingProduct(false);
      return;
    }
    if (!id) {
      setLoadingProduct(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingProduct(true);
      setProductError(null);
      try {
        const res = await fetch(`${API_BASE}/products/jeans/${id}`);
        if (!res.ok) {
          if (res.status === 404) throw new Error('Produk tidak ditemukan');
          throw new Error('Gagal memuat produk');
        }
        const data = await res.json();
        if (!cancelled) setProduct(data);
      } catch (err) {
        if (!cancelled) setProductError(err.message || 'Terjadi kesalahan');
      } finally {
        if (!cancelled) setLoadingProduct(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, productFromState]);

  const setFileFromInput = useCallback((file) => {
    if (userPreviewRef.current) {
      URL.revokeObjectURL(userPreviewRef.current);
      userPreviewRef.current = null;
    }
    setUserFile(file);
    setError(null);
    setResult(null);
    if (file) {
      const url = URL.createObjectURL(file);
      userPreviewRef.current = url;
      setUserPreview(url);
    } else {
      setUserPreview(null);
    }
  }, []);

  const onUserFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) setFileFromInput(file);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) setFileFromInput(file);
  }, [setFileFromInput]);

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (!productImageKey) {
      setError('Produk ini tidak memiliki gambar.');
      return;
    }
    if (!userFile) {
      setError('Drop atau pilih foto Anda (gambar orang) untuk try-on.');
      return;
    }
    if (!userFile.type.startsWith('image/')) {
      setError('File harus berupa gambar.');
      return;
    }
    setLoading(true);
    try {
      const form = new FormData();
      form.append('product_image_key', productImageKey);
      form.append('user_image', userFile);
      const res = await fetch(TRYON_URL, { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.detail || data.message || `Error ${res.status}`);
        return;
      }
      setResult({
        result_key: data.result_key,
        message: data.message || 'Hasil try-on disimpan.',
      });
    } catch (err) {
      setError(err.message || 'Gagal memproses try-on. Periksa koneksi dan backend.');
    } finally {
      setLoading(false);
    }
  };

  const resultImageUrl = result?.result_key ? imageUrlForKey(result.result_key) : null;

  if (loadingProduct) {
    return (
      <>
        <Navbar />
        <div style={{ minHeight: '100vh', padding: '40px 20px', textAlign: 'center', color: '#666' }}>
          Memuat produk...
        </div>
      </>
    );
  }

  if (productError || !product) {
    return (
      <>
        <Navbar />
        <div style={{ maxWidth: '720px', margin: '0 auto', padding: '24px 16px' }}>
          <button
            type="button"
            onClick={() => navigate('/ecommerce')}
            style={{
              padding: '10px 20px',
              marginBottom: '20px',
              border: '1px solid #ddd',
              borderRadius: '8px',
              backgroundColor: 'white',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            ← Kembali ke Daftar Produk
          </button>
          <p style={{ color: '#c00', fontSize: '16px' }}>{productError || 'Produk tidak ditemukan'}</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div
        style={{
          maxWidth: '900px',
          margin: '0 auto',
          padding: '24px 16px',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <button
          type="button"
          onClick={() => navigate(`/ecommerce/${id}`)}
          style={{
            padding: '10px 20px',
            marginBottom: '24px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            backgroundColor: 'white',
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          ← Kembali ke Produk
        </button>

        <h1
          style={{
            fontSize: '22px',
            fontWeight: '600',
            marginBottom: '4px',
            color: '#111',
          }}
        >
          Virtual Try-On
        </h1>
        {product?.product_name && (
          <p style={{ fontSize: '14px', color: '#666', marginBottom: '24px' }}>
            {product.product_name}
          </p>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          {/* Foto produk */}
          <div>
            <p
              style={{
                fontSize: '14px',
                fontWeight: '600',
                marginBottom: '8px',
                color: '#333',
              }}
            >
              Foto produk
            </p>
            <div
              style={{
                width: '100%',
                aspectRatio: '1',
                maxHeight: '320px',
                minHeight: '200px',
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1px solid #eee',
                backgroundColor: '#f5f5f5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {productImageUrl ? (
                <img
                  src={productImageUrl}
                  alt={product?.product_name || 'Produk'}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                  }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#999',
                    fontSize: '14px',
                  }}
                >
                  Tidak ada gambar
                </div>
              )}
            </div>
          </div>

          {/* Area drop gambar pengguna */}
          <div>
            <p
              style={{
                fontSize: '14px',
                fontWeight: '600',
                marginBottom: '8px',
                color: '#333',
              }}
            >
              Foto Anda
            </p>
            <div
              onDrop={onDrop}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              style={{
                width: '100%',
                aspectRatio: '1',
                maxHeight: '320px',
                minHeight: '200px',
                borderRadius: '12px',
                border: `2px dashed ${dragOver ? '#000' : '#ccc'}`,
                backgroundColor: dragOver ? '#f0f0f0' : '#fafafa',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                gap: '12px',
                cursor: 'pointer',
                transition: 'background-color 0.15s, border-color 0.15s',
                overflow: 'hidden',
              }}
              onClick={() => document.getElementById('tryon-user-file').click()}
            >
              <input
                id="tryon-user-file"
                type="file"
                accept="image/*"
                onChange={onUserFileChange}
                style={{ display: 'none' }}
              />
              {userPreview ? (
                <img
                  src={userPreview}
                  alt="Preview Anda"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                    borderRadius: '10px',
                  }}
                />
              ) : (
                <>
                  <span style={{ fontSize: '48px', opacity: 0.5 }}>📷</span>
                  <span style={{ fontSize: '14px', color: '#666', textAlign: 'center', padding: '0 16px' }}>
                    Drop foto di sini atau klik untuk pilih
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div
            style={{
              padding: '12px 14px',
              marginTop: '16px',
              backgroundColor: '#fef2f2',
              color: '#b91c1c',
              borderRadius: '8px',
              fontSize: '14px',
            }}
          >
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading || !userFile}
          style={{
            marginTop: '24px',
            padding: '14px 32px',
            fontSize: '16px',
            fontWeight: '600',
            color: '#fff',
            backgroundColor: loading ? '#9ca3af' : (userFile ? '#000' : '#ccc'),
            border: 'none',
            borderRadius: '8px',
            cursor: loading || !userFile ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Memproses...' : 'Generate'}
        </button>

        {result && (
          <div
            style={{
              marginTop: '32px',
              padding: '20px',
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              backgroundColor: '#fafafa',
            }}
          >
            <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px', color: '#111' }}>
              Hasil Try-On
            </h2>
            {resultImageUrl && (
              <div
                style={{
                  width: '100%',
                  maxWidth: '400px',
                  aspectRatio: '1',
                  minHeight: '200px',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: '1px solid #eee',
                  marginBottom: '12px',
                  backgroundColor: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img
                  src={resultImageUrl}
                  alt="Hasil try-on"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                  }}
                />
              </div>
            )}
            <p style={{ fontSize: '14px', color: '#666' }}>{result.message}</p>
          </div>
        )}
      </div>
    </>
  );
}
