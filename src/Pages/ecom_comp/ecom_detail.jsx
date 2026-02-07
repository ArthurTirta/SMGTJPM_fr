import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../../section/Navbar';

const API_BASE = 'http://localhost:8000/api/v1';

export default function EcomDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchProduct() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_BASE}/products/jeans/${id}`);
        if (!res.ok) {
          if (res.status === 404) throw new Error('Produk tidak ditemukan');
          throw new Error('Gagal memuat detail produk');
        }
        const data = await res.json();
        if (!cancelled) setProduct(data);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Terjadi kesalahan');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchProduct();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <>
        <Navbar />
        <div style={{ minHeight: '100vh', padding: '40px 20px', textAlign: 'center', color: '#666' }}>
          Memuat detail produk...
        </div>
      </>
    );
  }

  if (error || !product) {
    return (
      <>
        <Navbar />
        <div style={{ minHeight: '100vh', padding: '40px 20px', maxWidth: '1200px', margin: '0 auto' }}>
          <button
            onClick={() => navigate('/ecommerce')}
            style={{
              padding: '10px 20px',
              marginBottom: '20px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              backgroundColor: 'white',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            ← Kembali ke Produk
          </button>
          <p style={{ color: '#c00', fontSize: '18px' }}>{error || 'Produk tidak ditemukan'}</p>
        </div>
      </>
    );
  }

  const priceDisplay = product.price_usd != null
    ? `$${Number(product.price_usd).toFixed(2)}`
    : '—';
  const images = product.pdp_images_s3 && Array.isArray(product.pdp_images_s3)
    ? product.pdp_images_s3
    : product.feature_image_s3
      ? [product.feature_image_s3]
      : [];

  return (
    <>
      <Navbar />
      <div style={{
        minHeight: '100vh',
        padding: '40px 20px',
        maxWidth: '1200px',
        margin: '0 auto',
        boxSizing: 'border-box'
      }}>
        <button
          onClick={() => navigate('/ecommerce')}
          style={{
            padding: '10px 20px',
            marginBottom: '30px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            backgroundColor: 'white',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          ← Kembali ke Produk
        </button>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '40px',
          alignItems: 'start'
        }}>
          {/* Gambar produk */}
          <div>
            <div style={{
              width: '100%',
              aspectRatio: '1',
              backgroundColor: '#f0f0f0',
              borderRadius: '8px',
              overflow: 'hidden',
              marginBottom: '12px'
            }}>
              {product.feature_image_s3 ? (
                <img
                  src={product.feature_image_s3}
                  alt={product.product_name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                  No image
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {images.slice(0, 6).map((url, i) => (
                  <div
                    key={i}
                    style={{
                      width: '60px',
                      height: '60px',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      border: '1px solid #eee'
                    }}
                  >
                    <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info produk */}
          <div>
            {product.brand && (
              <p style={{ fontSize: '14px', color: '#666', marginBottom: '4px' }}>{product.brand}</p>
            )}
            <h1 style={{ fontSize: '28px', marginBottom: '12px', lineHeight: '1.3' }}>
              {product.product_name}
            </h1>
            <p style={{ fontSize: '26px', fontWeight: 'bold', marginBottom: '8px' }}>
              {priceDisplay}
            </p>
            {product.discount > 0 && (
              <p style={{ fontSize: '14px', color: '#0a0', fontWeight: 'bold', marginBottom: '16px' }}>
                Diskon {Math.round(product.discount)}%
              </p>
            )}
            {product.sku && (
              <p style={{ fontSize: '14px', color: '#888', marginBottom: '16px' }}>SKU: {product.sku}</p>
            )}

            {product.description && (
              <p style={{ fontSize: '16px', lineHeight: '1.6', color: '#444', marginBottom: '20px' }}>
                {product.description}
              </p>
            )}

            {product.meta_info && (
              <div style={{ fontSize: '14px', lineHeight: '1.6', color: '#666', marginBottom: '20px', whiteSpace: 'pre-wrap' }}>
                {product.meta_info}
              </div>
            )}

            {product.feature_list && Array.isArray(product.feature_list) && product.feature_list.length > 0 && (
              <ul style={{ paddingLeft: '20px', marginBottom: '20px', color: '#555' }}>
                {product.feature_list.map((item, i) => (
                  <li key={i} style={{ marginBottom: '4px' }}>{item}</li>
                ))}
              </ul>
            )}

            {product.pdp_url && (
              <a
                href={product.pdp_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-block',
                  marginBottom: '20px',
                  fontSize: '14px',
                  color: '#007bff'
                }}
              >
                Lihat di toko asli →
              </a>
            )}

            <button style={{
              padding: '15px 30px',
              marginTop: '10px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontSize: '18px',
              cursor: 'pointer'
            }}>
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
