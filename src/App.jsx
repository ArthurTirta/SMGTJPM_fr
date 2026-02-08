import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import Navbar from './section/trash/navbar' 
import Hero from './section/trash/hero'
import NavbarDP from './section/NavbarDP'
import HeroDp from './section/HeroDP'
import Vision from './section/vision'
import ChatInterface from './section/ChatInterface'
import Classes from './section/classes'
import Banner from './section/banner'
import Slider from './section/slider'
import Contact from './section/Footer'
import { useEffect } from 'react'
import { Routes, Route, BrowserRouter as Router, useLocation } from 'react-router-dom'
import Home from './Pages/Home'
import Games from './Pages/games'
import BerandaEcom from './Pages/ecommerce'
import EcomDetail from './Pages/ecom_comp/ecom_detail'
import EcomAddProduct from './Pages/ecom_comp/ecom_add_product'
import AI_tryon from './section/AI_tryon'
import AI from './section/AI'

/** Pelacak halaman: log ke console setiap kali route berubah */
function RouteTracker() {
  const location = useLocation()
  useEffect(() => {
    const pathname = location.pathname
    const pageName =
      pathname === '/' ? 'Home' :
      pathname === '/games' ? 'Games' :
      pathname === '/ecommerce' ? 'Ecommerce (Daftar Produk)' :
      pathname.startsWith('/ecommerce/') ? `Ecommerce (Detail Produk #${pathname.split('/').pop()})` :
      pathname
    console.log('[RouteTracker] Halaman berubah:', {
      pathname,
      pageName,
      search: location.search || undefined,
      timestamp: new Date().toISOString(),
    })
  }, [location.pathname, location.search])
  return null
}

function App() {
  return (
    <>
    <Router>
    <RouteTracker />
    <Routes>
      <Route path='/' element={<Home/>}/>
      <Route path='/games' element={<Games/>}/>
      <Route path='*' element={<Home/>}/>
      <Route path='/ecommerce' element={<BerandaEcom/>}/>
      <Route path='/ecommerce/add' element={<EcomAddProduct/>}/>
      <Route path='/ecommerce/:id/tryon' element={<AI_tryon/>}/>
      <Route path='/ecommerce/:id' element={<EcomDetail/>}/>
    </Routes>
    <AI />
    </Router>
    </>
  )
}

export default App
