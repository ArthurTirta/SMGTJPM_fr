import React, {useEffect, useRef, useState} from 'react';
import { kontak } from '../constant/index.js';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Link } from 'react-scroll';
import Games from '../Pages/games.jsx';
import { useNavigate } from 'react-router-dom';
import BerandaEcom from '../Pages/ecommerce.jsx';

function Navbar () {
  const Navigate= useNavigate()
  const navRef = useRef(null);  
  const linksRef = useRef([]);  
  const linksReff = useRef(null);  
  const contactRef = useRef(null);  
  const topLineRef = useRef(null);  
  const bottomLineRef = useRef(null);  
  const tl = useRef(null);
  const iconTL = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [showBurger, SetShowBurger] = useState(true);

  useGSAP(() => {
    gsap.set(navRef.current, {xPercent:100});
    gsap.set ([linksRef.current, contactRef.current],
    {
      autoAlpha :0,
      x :-20,
    }
    );

    tl.current = gsap
      .timeline({paused:true})
      .to(navRef.current,{
        xPercent:0,
        duration:1,
        ease: "power3.out",
      })
      .to(linksRef.current,{
        autoAlpha:1,
        x:0,
        stagger:0.1,
        duration: 0.5,
        ease: "power2.out",
        }, "<")
      .to(contactRef.current,{
        autoAlpha:1,
        x: 0,
        duration: 0.5,
        ease:"power2.out",
      }, "<+0.2")

  iconTL.current = gsap
    .timeline({paused:true})
    .to(topLineRef.current,{
      rotate:45,
      y:3.3,
      duration:0.3,
      ease : 'power2.inOut',
    })
    .to(bottomLineRef.current,{
      rotate:-45,
      y:-3.3,
      duration:0.3,
      ease : 'power2.inOut',
    },"<")

  },[]); 

  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      SetShowBurger(currentScrollY <= lastScrollY || currentScrollY < 10|| isOpen == true)
      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll,{
      passive : true,
    });


    return () => window.removeEventListener("scroll",handleScroll);
  })
  const toggleMenu =() => {
    if(isOpen){
      tl.current.reverse();
      iconTL.current.reverse();
    }else{
      tl.current.play();
      iconTL.current.play();
    }
    setIsOpen(!isOpen);
  };
  return(
    <>
      <nav ref={navRef} className='fixed z-50 flex flex-col justify-around w-full h-full px-10 uppercase bg-primary lg:text-white/60 py-0 md:w-1/2 md:left-1/2 text-ivory'>
        <div className='flex flex-col text-5xl gap-y-2 md:text-6xl lg:text-7xl '>
          {["home","classes","contact"].map(
            (section, index) => (
              <div key={index} ref={(el) => (linksRef.current[index] = el)}>
                <Link href="" className='transition-all duration-300 cursor-pointer hover:text-white' onClick={()=>Navigate('/home')} to={`${section}`} smooth offset={0} duration={2000}>
                  {section}
                </Link>
              </div>
            )
          )}
          <div>
            <div ref={(el) => (linksReff.current= el)}>
                <Link href="" className='transition-all duration-300 cursor-pointer hover:text-white' onClick={()=>Navigate('/games')} to={<Games/>} smooth offset={0} duration={2000}> Play
                </Link>
                <br />
                <Link href="" className='transition-all duration-300 cursor-pointer hover:text-white' onClick={()=>Navigate('/ecommerce')} to={<BerandaEcom></BerandaEcom>} smooth offset={0} duration={2000}> E-Commerce
                </Link>
              </div>
          </div>
        </div>
        <div ref={contactRef} className='font-light'>
          <p className='tracking-wider text-white/50 '> Email </p>
          <p className='text-xl tracking-widest lowercase text-pretty '> smgtjemaatpnielmanggar@gmail.com </p>
        </div>
        <div className='font-light'>
          <p className='tracking-wider text-white/50'> Social Media</p>
          <div className='flex fle-x-row flex-wrap md:flex-row gap-x-2'>{kontak.map(
            (social,index) => (
            <a href={social.href} key={index} className=' text-sm leading-loose tracking-widest uppercase hover:text-white transition-colors duration-300 ' >
              {social.name}
              <img src={social.gambar} alt="" />
            </a>
          )
          )
          } </div>
        </div>
      </nav>

      <div className='fixed z-50 flex flex-col items-center justify-center gap-1 transition-all duration-300  bg-primary rounded-full cursor-pointer w-14 h-14 md:w-20 md:h-20 top-4 right-10' onClick={toggleMenu} 
      style={showBurger ? 
        {clipPath: "circle(50% at 50% 50%)"}
        : {clipPath: "circle(0% at 50% 50%)"}
      }>
        <span ref={ topLineRef } className='block w-8 h-0.5 bg-ivory rounded-full origin-center'></span>
        <span ref={ bottomLineRef } className='block w-8 h-0.5 bg-ivory rounded-full origin-center'></span>
      </div>
    </>
    )
};

export default Navbar;