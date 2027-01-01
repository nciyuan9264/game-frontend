import hero from '../assets/hero.webp';

export function RoomArtwork() {
  return <div className="hn-room-artwork" data-hunao-room-artwork>
    <span aria-hidden="true">ON YOUR<br /><b>MARKS.</b></span>
    <img src={hero} alt="古怪运动员集合" />
  </div>;
}
