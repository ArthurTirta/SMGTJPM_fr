import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../section/Navbar';
import { useNavigate, useLocation} from 'react-router-dom'; 
const API_BASE = 'http://localhost:8000/api/v1';
const PRODUCTS_PER_PAGE = 12;

/** True if value is full URL (jangan lewat proxy backend). */
function isAbsoluteUrl(value) {
  if (!value || typeof value !== 'string') return false;
  const s = value.trim();
  return s.startsWith('http://') || s.startsWith('https://');
}

/** URL gambar: utamakan images_minio (proxy), fallback feature_image_s3 */
function getProductThumbnailUrl(product) {
  const minio = product.images_minio;
  if (minio && Array.isArray(minio) && minio.length > 0) {
    const key = minio[0];
    return isAbsoluteUrl(key) ? key : `${API_BASE}/products/image/${encodeURIComponent(key)}`;
  }
  return product.feature_image_s3 || null;
}

export default function BerandaEcom() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState(''); // nilai di input (bisa di-debounce)
  const [currentPage, setCurrentPage] = useState(1);
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Debounce search: kirim ke API setelah user berhenti mengetik
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchQuery(searchInput);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Fetch produk dari API (database smgt - jeans)
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        per_page: String(PRODUCTS_PER_PAGE),
      });
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      const res = await fetch(`${API_BASE}/products/jeans?${params}`);
      if (!res.ok) throw new Error('Gagal memuat produk');
      const data = await res.json();
      setProducts(data.items || []);
      setTotalCount(data.total ?? 0);
      setTotalPages(data.total_pages ?? 0);
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan');
      setProducts([]);
      setTotalCount(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    if (endPage - startPage < maxVisiblePages - 1) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    for (let i = startPage; i <= endPage; i++) pages.push(i);
    return pages;
  };

  const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const endIndex = Math.min(startIndex + products.length, totalCount);

  return (
    <>
      <Navbar />
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        padding: '20px',
        boxSizing: 'border-box'
      }}>

        {/* Search Bar + Tombol Add */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '40px',
          marginTop: '20px'
        }}>
          <button
            type="button"
            onClick={() => navigate('/ecommerce/add')}
            style={{
              width: '52px',
              height: '52px',
              padding: '0',
              fontSize: '14px',
              fontWeight: '600',
              border: '2px solid #ddd',
              borderRadius: '8px',
              outline: 'none',
              cursor: 'pointer',
              backgroundColor: '#fff',
              flexShrink: 0
            }}
          >
            Add
          </button>
          <input
            type="text"
            placeholder="Cari produk (nama atau merek)..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            style={{
              width: '100%',
              maxWidth: '600px',
              padding: '15px 20px',
              fontSize: '16px',
              border: '2px solid #ddd',
              borderRadius: '8px',
              outline: 'none'
            }}
          />
        </div>

        {/* Error */}
        {error && (
          <div style={{
            textAlign: 'center',
            padding: '20px',
            color: '#c00',
            backgroundColor: '#ffe0e0',
            borderRadius: '8px',
            marginBottom: '20px',
            maxWidth: '600px',
            margin: '0 auto 20px'
          }}>
            {error}. Pastikan backend FastAPI berjalan di http://localhost:8000
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
            Memuat produk...
          </div>
        )}

        {/* Product Grid */}
        {!loading && !error && (
          <div style={{ flex: 1, marginBottom: '40px' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: '20px',
              maxWidth: '1400px',
              margin: '0 auto',
              width: '100%'
            }}>
              {products.map((product) => (
                <div
                  key={product.id}
                  onClick={() => navigate(`/ecommerce/${product.id}`)} 
                  style={{
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    padding: '15px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-5px)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div style={{
                    width: '100%',
                    aspectRatio: '1',
                    backgroundColor: '#f0f0f0',
                    borderRadius: '4px',
                    marginBottom: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden'
                  }}>
                    {(() => {
                      const thumb = getProductThumbnailUrl(product);
                      return thumb ? (
                      <img
                        src={thumb}
                        alt={product.product_name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                    ) : (
                      <span style={{ color: '#999' }}>No image</span>
                    );
                    })()}
                  </div>
                  <h3 style={{
                    margin: '10px 0',
                    fontSize: '16px',
                    textAlign: 'center'
                  }}>
                    {product.product_name}
                  </h3>
                  {product.brand && (
                    <p style={{ margin: '0', fontSize: '14px', color: '#666' }}>
                      {product.brand}
                    </p>
                  )}
                  <p style={{
                    margin: '5px 0',
                    fontSize: '18px',
                    fontWeight: 'bold'
                  }}>
                    {product.price_usd != null
                      ? `$${Number(product.price_usd).toFixed(2)}`
                      : '—'}
                  </p>
                  {product.discount > 0 && (
                    <span style={{
                      fontSize: '12px',
                      color: '#0a0',
                      fontWeight: 'bold'
                    }}>
                      {Math.round(product.discount)}% off
                    </span>
                  )}
                </div>
              ))}
            </div>

            {products.length === 0 && (
              <div style={{
                textAlign: 'center',
                padding: '60px 20px',
                fontSize: '18px',
                color: '#999'
              }}>
                Tidak ada produk ditemukan
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && totalPages > 1 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '10px',
            paddingBottom: '20px'
          }}>
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              style={{
                padding: '10px 15px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                backgroundColor: currentPage === 1 ? '#f5f5f5' : 'white',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1
              }}
            >
              Previous
            </button>

            {getPageNumbers()[0] > 1 && (
              <>
                <button
                  onClick={() => handlePageChange(1)}
                  style={{
                    padding: '10px 15px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    backgroundColor: 'white',
                    cursor: 'pointer'
                  }}
                >
                  1
                </button>
                {getPageNumbers()[0] > 2 && <span>...</span>}
              </>
            )}

            {getPageNumbers().map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => handlePageChange(pageNum)}
                style={{
                  padding: '10px 15px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  backgroundColor: currentPage === pageNum ? '#007bff' : 'white',
                  color: currentPage === pageNum ? 'white' : 'black',
                  cursor: 'pointer',
                  fontWeight: currentPage === pageNum ? 'bold' : 'normal'
                }}
              >
                {pageNum}
              </button>
            ))}

            {getPageNumbers().length > 0 && getPageNumbers()[getPageNumbers().length - 1] < totalPages && (
              <>
                {getPageNumbers()[getPageNumbers().length - 1] < totalPages - 1 && <span>...</span>}
                <button
                  onClick={() => handlePageChange(totalPages)}
                  style={{
                    padding: '10px 15px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    backgroundColor: 'white',
                    cursor: 'pointer'
                  }}
                >
                  {totalPages}
                </button>
              </>
            )}

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={{
                padding: '10px 15px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                backgroundColor: currentPage === totalPages ? '#f5f5f5' : 'white',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1
              }}
            >
              Next
            </button>
          </div>
        )}

        {/* Page Info */}
        {!loading && !error && totalCount > 0 && (
          <div style={{
            textAlign: 'center',
            paddingBottom: '20px',
            fontSize: '14px',
            color: '#666'
          }}>
            Halaman {currentPage} dari {totalPages} | Menampilkan {startIndex + 1}–{endIndex} dari {totalCount} produk
          </div>
        )}
      </div>
    </>
  );
}
