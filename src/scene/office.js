import { useEffect, useState } from "react";

const files = import.meta.glob("./photos/*.webp", { eager: true, query: "?url", import: "default" });
const photo = (name, alt) => ({ filename: new URL(files[`./photos/${name}.webp`], window.location.href).href, alt });

// On the wall until there are some on the "Office page" in Storyblok.
const PHOTOS = [
  photo("tower-bridge", "Tower Bridge, seen over the walls of the Tower of London"),
  photo("the-shard", "The Shard, beyond the rooftops of the Tower of London"),
  photo("the-city", "The skyline of the City of London"),
  photo("westminster-abbey", "Sunlight through the windows of the Lady Chapel in Westminster Abbey"),
  photo("white-tower", "Zak at the White Tower in the Tower of London"),
  photo("royal-albert-hall", "The Royal Albert Hall"),
  photo("tower-of-london", "Zak at the Tower of London, with the Shard behind"),
  photo("weathervane", "A gold weathervane against a blue sky"),
];

/** What is set for the Office in Storyblok, with what is used when it isn't. */
export function readOffice(saved) {
  const photos = (saved?.photos || []).filter((one) => one?.filename);
  return {
    onHome: saved?.show_on_home !== false,
    scene: saved?.first === "window" ? "window" : "desk",
    photos: photos.length ? photos : PHOTOS,
  };
}

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
/** The time in the UK: { time: "14:30", hour: 14.5 }. */
export function useClock() {
  const [time, setTime] = useState(() => clock.format(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setTime(clock.format(new Date())), 5000);
    return () => clearInterval(timer);
  }, []);
  const [hours, minutes] = time.split(":").map(Number);
  return { time, hour: (hours % 24) + minutes / 60 };
}
