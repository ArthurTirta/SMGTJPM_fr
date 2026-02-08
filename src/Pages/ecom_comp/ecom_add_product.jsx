import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../section/Navbar';

const API_BASE = 'http://localhost:8000/api/v1';

const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  fontSize: '16px',
  border: '2px solid #ddd',
  borderRadius: '8px',
  outline: 'none',
  boxSizing: 'border-box',
};
const labelStyle = { display: 'block', marginBottom: '6px', fontWeight: '600', color: '#333' };
const blockStyle = { marginBottom: '20px' };

export default function EcomAddProduct() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    product_name: '',
    brand: '',
    price_usd: '',
    discount: '0',
    description: '',
    sku: '',
  });
  const [files, setFiles] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleFileChange = (e) => {
    const list = e.target.files ? Array.from(e.target.files) : [];
    setFiles(list);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const name = (form.product_name || '').trim();
    if (!name) {
      setError('Nama produk wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('product_name', name);
      fd.append('brand', (form.brand || '').trim());
      if (form.price_usd !== '' && form.price_usd != null) {
        fd.append('price_usd', String(form.price_usd));
      }
      fd.append('discount', form.discount !== '' ? String(form.discount) : '0');
      if (form.description != null) fd.append('description', form.description);
      if (form.sku != null) fd.append('sku', form.sku);

      files.forEach((file) => {
        fd.append('files', file);
      });

      const res = await fetch(`${API_BASE}/products`, {
        method: 'POST',
        body: fd,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Gagal menambah produk');
      }
      const data = await res.json();
      navigate(`/ecommerce/${data.id}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <div style={{
        minHeight: '100vh',
        padding: '40px 20px',
        maxWidth: '600px',
        margin: '0 auto',
        boxSizing: 'border-box',
      }}>
        <button
          type="button"
          onClick={() => navigate('/ecommerce')}
          style={{
            padding: '10px 20px',
            marginBottom: '24px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            backgroundColor: 'white',
            cursor: 'pointer',
            fontSize: '16px',
          }}
        >
          ← Kembali ke Produk
        </button>

        <h1 style={{ fontSize: '24px', marginBottom: '24px' }}>Tambah Produk</h1>

        {error && (
          <div style={{
            padding: '12px 16px',
            marginBottom: '20px',
            backgroundColor: '#ffe0e0',
            color: '#c00',
            borderRadius: '8px',
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={blockStyle}>
            <label style={labelStyle} htmlFor="product_name">Nama produk *</label>
            <input
              id="product_name"
              name="product_name"
              type="text"
              value={form.product_name}
              onChange={handleChange}
              placeholder="Contoh: Slim Fit Jeans"
              style={inputStyle}
              required
            />
          </div>

          <div style={blockStyle}>
            <label style={labelStyle} htmlFor="brand">Merek</label>
            <input
              id="brand"
              name="brand"
              type="text"
              value={form.brand}
              onChange={handleChange}
              placeholder="Contoh: Levi's"
              style={inputStyle}
            />
          </div>

          <div style={blockStyle}>
            <label style={labelStyle} htmlFor="price_usd">Harga (USD)</label>
            <input
              id="price_usd"
              name="price_usd"
              type="number"
              step="0.01"
              min="0"
              value={form.price_usd}
              onChange={handleChange}
              placeholder="0.00"
              style={inputStyle}
            />
          </div>

          <div style={blockStyle}>
            <label style={labelStyle} htmlFor="discount">Diskon (%)</label>
            <input
              id="discount"
              name="discount"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.discount}
              onChange={handleChange}
              style={inputStyle}
            />
          </div>

          <div style={blockStyle}>
            <label style={labelStyle} htmlFor="sku">SKU</label>
            <input
              id="sku"
              name="sku"
              type="text"
              value={form.sku}
              onChange={handleChange}
              placeholder="Kode SKU (opsional)"
              style={inputStyle}
            />
          </div>

          <div style={blockStyle}>
            <label style={labelStyle} htmlFor="description">Deskripsi</label>
            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Deskripsi produk (opsional)"
              rows={4}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          <div style={blockStyle}>
            <label style={labelStyle}>Foto produk (bisa banyak)</label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              style={{ ...inputStyle, padding: '10px' }}
            />
            {files.length > 0 && (
              <p style={{ marginTop: '8px', fontSize: '14px', color: '#666' }}>
                {files.length} file dipilih
              </p>
            )}
          </div>

          <div style={{ marginTop: '28px', display: 'flex', gap: '12px' }}>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '14px 28px',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? 'Menyimpan...' : 'Simpan Produk'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/ecommerce')}
              style={{
                padding: '14px 28px',
                backgroundColor: 'white',
                color: '#333',
                border: '2px solid #ddd',
                borderRadius: '8px',
                fontSize: '16px',
                cursor: 'pointer',
              }}
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
