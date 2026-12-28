import { useId } from 'react';

// Settlement illustration from the selected 静水留白 reference.
export function JourneyResultArtwork() {
 const id = useId();
 return <svg viewBox="0 0 270 154" fill="none" aria-hidden="true">
 <defs>
  <linearGradient id={`${id}-wine-piece`} x1="123" y1="32" x2="168" y2="121" gradientUnits="userSpaceOnUse"><stop stopColor="#C69B9F"/><stop offset=".27" stopColor="#986471"/><stop offset=".68" stopColor="#784554"/><stop offset="1" stopColor="#542F3D"/></linearGradient>
  <radialGradient id={`${id}-wine-head`} cx="0" cy="0" r="1" gradientTransform="translate(142 36) rotate(61) scale(32 27)" gradientUnits="userSpaceOnUse"><stop stopColor="#C79AA1"/><stop offset=".54" stopColor="#966170"/><stop offset="1" stopColor="#60394B"/></radialGradient>
  <linearGradient id={`${id}-ivory-piece`} x1="85" y1="70" x2="109" y2="122" gradientUnits="userSpaceOnUse"><stop stopColor="#FFFDFA"/><stop offset=".6" stopColor="#E8DECB"/><stop offset="1" stopColor="#C6B69D"/></linearGradient>
  <linearGradient id={`${id}-floor`} x1="62" y1="99" x2="208" y2="148" gradientUnits="userSpaceOnUse"><stop stopColor="#EBE4D8"/><stop offset="1" stopColor="#F7F3EB"/></linearGradient>
  <filter id={`${id}-piece-shadow`}><feGaussianBlur stdDeviation="3"/></filter>
 </defs>
 <circle cx="139" cy="71" r="63" fill="#EDE5D8" opacity=".6"/>
 <path d="M84 32a67 67 0 0 1 109 3M72 50a73 73 0 0 1 126-24" stroke="#B39C77" strokeOpacity=".24" strokeWidth=".65"/>
 <path d="M38 117l89-41 105 41-88 31-106-31Z" fill={`url(#${id}-floor)`}/>
 <g stroke="#C9BBA4" strokeWidth=".65" strokeOpacity=".7"><path d="m38 117 106 31 88-31-105-41-89 41Z"/><path d="m62 106 107 33m-81-45 109 35m-46-45-89 40m115-30-89 38m115-28-87 38"/></g>
 <path d="m62 112 31-13 15 6 18-7 18 7 26-11" stroke="#A18A64" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 4" opacity=".55"/>
 <ellipse cx="155" cy="120" rx="33" ry="7" fill="#775647" opacity=".15" filter={`url(#${id}-piece-shadow)`}/>
 <ellipse cx="94" cy="110" rx="22" ry="5" fill="#84715C" opacity=".12" filter={`url(#${id}-piece-shadow)`}/>
 <g opacity=".92"><path d="M91 88c.1 8-2 12-7 17-2 2-4 3-4 5 0 3 7 5 15 5s15-2 15-5c0-2-3-3-5-5-4-5-6-10-6-17" fill={`url(#${id}-ivory-piece)`} stroke="#C5B6A0" strokeWidth=".7"/><ellipse cx="95" cy="110" rx="15" ry="4.5" fill="#D7CAB5"/><path d="M81 109c5 4 21 4 28 0" stroke="#FBF8EF" strokeWidth=".9"/><circle cx="95" cy="80" r="10.8" fill={`url(#${id}-ivory-piece)`} stroke="#C8BDA9" strokeWidth=".75"/><path d="M89 74c1-2 3-3 6-3" stroke="white" strokeWidth="1.3" opacity=".9" strokeLinecap="round"/></g>
 <path d="M143 60c1 16-2 30-11 44-3 4-8 7-8 12 0 6 12 10 28 10s29-4 29-10c0-5-6-8-9-12-9-14-13-28-11-44" fill={`url(#${id}-wine-piece)`} stroke="#633D4A" strokeWidth="1"/>
 <ellipse cx="152" cy="116" rx="28.5" ry="8.5" fill="#815263" stroke="#663F4D" strokeWidth=".6"/>
 <path d="M126 114c7 8 43 9 52 0" stroke="#C7979C" strokeWidth="1" opacity=".8"/>
 <path d="M143 69c0 15-3 27-9 36" stroke="#CEA4A6" strokeWidth="1.2" opacity=".5" strokeLinecap="round"/>
 <circle cx="152" cy="44" r="20" fill={`url(#${id}-wine-head)`} stroke="#714654" strokeWidth="1"/>
 <path d="M139 34c3-4 7-6 13-6" stroke="#E4BDC0" strokeWidth="1.5" strokeLinecap="round" opacity=".65"/>
 <path d="m203 51 3 4-3 4-3-4 3-4Z" fill="#B9A174" opacity=".8"/><circle cx="67" cy="75" r="1.5" fill="#B9A174" opacity=".6"/><path d="M214 72h7m-3.5-3.5v7" stroke="#B9A174" strokeWidth=".8" opacity=".5"/>
 </svg>}
