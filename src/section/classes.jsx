import { useState,useEffect } from "react";
import {kelas} from "../constant/index.js"
import { IoIosArrowForward,IoIosArrowBack } from "react-icons/io";

export default function Classes(){
const [currentIndex,setCurrentIndex] = useState(0);

useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % kelas.length);
    }, 3000);
    
    return () => clearInterval(interval);
},[currentIndex])

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % kelas.length);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + kelas.length) % kelas.length);
  };

  const goToSlide = (index) => {
    setCurrentIndex(index);
  };
    return(
        <section id="classes" className="bg-primary min-h-screen min-w-screen flex-col justify-center items-center text-black gap-10 flex p-3">
            <p> CLASSES</p>
            <p className="text-5xl"> Engaging Ministry Classes for All Ages</p>
            <p className="text-xl">Our ministry offers a variety of classes designed to nurture children's spiritual growth. Each program is tailored to meet the unique needs of different age groups.</p>
            
        <div className="flex flex-row w-full max-w-4xl justify-center gap-4 md:gap-10 "> 
            <button onClick={goToPrevious} className=" scale-200 transition-all hover:scale-250"> <IoIosArrowBack></IoIosArrowBack> </button>
            <div className="relative w-full md:w-2/3  flex-1">
            <div className="relative h-120 overflow-hidden rounded-2xl">
                {kelas.map((bagian,index) => {
                    let terpilih = "translate-x-full opacity-0";
                    if (index === currentIndex){
                    terpilih = "translate-x-0 opacity-100 scale-100";                    
                    } else if (index === (currentIndex - 1 + kelas.length) % kelas.length) {
                    terpilih = '-translate-x-full opacity-0 scale-95';}

                    return(
                    <div key={index} className={`absolute inset-0 transition-all duration-500 ease-in-out transform flex flex-col items-center ${ terpilih }`}>
                        <img src={bagian.image} alt="" className=" w-full max-w-2xl h-48 md:h-64 object-cover shadow-lg mb-4 rounded-lg"/>
                        <p className="text-lg md:text-2xl">{bagian.name}</p>
                        <p className="text-sm md:text-xl max-w-2xl leading-relaxed">{bagian.description}</p>
                        
                    </div>
                    )} )}
            </div>

            </div>
             <button onClick={goToNext} className="scale-200 transition-all hover:scale-250"> <IoIosArrowForward></IoIosArrowForward> </button>

        </div>
            <div className="flex flex-row w-full gap-20 justify-center items-center">

                <button className="border-2 w-20 h-10 lg:hover:scale-120"> Learn More</button>
                <div className="flex flex-row gap-2 justify-center items-center lg:hover:scale-120">
                    <button className="border-black"> Join  </button>
                <IoIosArrowForward></IoIosArrowForward>
            </div>
                </div>
        </section>
    )
}