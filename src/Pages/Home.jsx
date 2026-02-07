import Navbar from '../section/Navbar'
import NavbarDP from '../section/NavbarDP'
import HeroDp from '../section/HeroDP'
import Vision from '../section/vision'
// import ChatInterface from './section/ChatInterface'
import Classes from '../section/classes'
import Banner from '../section/banner'
import Slider from '../section/slider'
import Contact from '../section/Footer'
// import ChatInterface2 from '../section/ChatInterface2'
import ChatInterface3 from '../section/ChatInterface3'
function Home() {
  return (
    <>

    <div className='w-screen min-h-screen p-0 m-0'>
      {/* <NavbarDP></NavbarDP> */}
      <Navbar></Navbar>
      <HeroDp></HeroDp>
      <Vision></Vision>
      <Classes></Classes>
      {/* <ChatInterface /> */}
      <Banner></Banner>
      <Slider></Slider>
      <Contact></Contact>
      <ChatInterface3></ChatInterface3>
      {/* <ChatInterface2></ChatInterface2> */}
      {/* <Navbar></Navbar> */}

      {/* <Hero></Hero> */}
      {/* <Service/> */}
      

    </div>
    </>
  )
}

export default Home
