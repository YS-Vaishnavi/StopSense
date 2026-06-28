import './App.css';
import { GoogleMap, LoadScript, Marker, Autocomplete, DirectionsRenderer } from '@react-google-maps/api';
import { useState, useEffect, useRef } from 'react';

const mapContainerStyle = {
  width: "100%",
  height: "100%"
};

function App(){

const [currentLocation,setCurrentLocation]=useState({
lat:17.385044,
lng:78.486671
});

const [animatedPosition,setAnimatedPosition]=useState(currentLocation);

const [destination,setDestination]=useState(null);
const [searchText,setSearchText]=useState("");

const [directions,setDirections]=useState(null);

const [distance,setDistance]=useState("");
const [duration,setDuration]=useState("");
const [remainingTime,setRemainingTime]=useState("");

const [alertTime,setAlertTime]=useState(null);
const [journeyStarted,setJourneyStarted]=useState(false);

const [alertTriggered,setAlertTriggered]=useState(false);
const [showAlert,setShowAlert]=useState(false);
const [showStartPopup,setShowStartPopup]=useState(false);

const autoCompleteRef=useRef(null);
const audioRef = useRef(null);   // 🔥 audio ref



/* 🔔 ALERT FUNCTION */
function triggerAlert(){

// 🔊 play looping sound instantly
if(audioRef.current){
audioRef.current.currentTime = 0;
audioRef.current.loop = true;
audioRef.current.play();
}

// 🚨 show UI
setShowAlert(true);

// 📳 vibration
if(navigator.vibrate){
navigator.vibrate([500,300,500]);
}

// 🔔 notification
if(Notification.permission === "granted"){
new Notification("StopSense Alert 🚍",{
body:"You are near your destination!"
});
}

}



/* 📍 INITIAL SETUP */
useEffect(()=>{

// notification permission
if(Notification.permission !== "granted"){
Notification.requestPermission();
}

// 🔥 preload audio
audioRef.current = new Audio(
"https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg"
);

navigator.geolocation.getCurrentPosition((position)=>{
const loc = {
lat:position.coords.latitude,
lng:position.coords.longitude
};

setCurrentLocation(loc);
setAnimatedPosition(loc);
});

},[]);



/* 🔁 SMOOTH MARKER MOVEMENT */
function animateMarker(newLocation){

const steps = 20;

const latDiff = (newLocation.lat - animatedPosition.lat) / steps;
const lngDiff = (newLocation.lng - animatedPosition.lng) / steps;

let i = 0;

const interval = setInterval(()=>{

setAnimatedPosition(prev => ({
lat: prev.lat + latDiff,
lng: prev.lng + lngDiff
}));

i++;

if(i >= steps){
clearInterval(interval);
}

},50);
}



/* ⏱️ LIVE ETA */
useEffect(()=>{

if(!destination || !alertTime || !journeyStarted) return;

const updateETA = () => {

navigator.geolocation.getCurrentPosition((position)=>{

const current = {
lat: position.coords.latitude,
lng: position.coords.longitude
};

setCurrentLocation(current);
animateMarker(current);

const directionsService =
new window.google.maps.DirectionsService();

directionsService.route({
origin: current,
destination: destination,
travelMode: window.google.maps.TravelMode.DRIVING
},

(result,status)=>{

if(status==="OK"){

const leg = result.routes[0].legs[0];

setRemainingTime(leg.duration.text);

const remainingMinutes =
parseInt(leg.duration.text);

if(
remainingMinutes <= alertTime &&
!alertTriggered
){
triggerAlert();
setAlertTriggered(true);
}

}

});

});

};

const intervalId = setInterval(updateETA,15000);
updateETA();

return ()=> clearInterval(intervalId);

},[destination,alertTime,journeyStarted,alertTriggered]);



/* 📍 PLACE SELECT */
function onPlaceChanged(){

const place = autoCompleteRef.current.getPlace();

setSearchText(place.formatted_address);

const dest={
lat:place.geometry.location.lat(),
lng:place.geometry.location.lng()
};

// reset
setAlertTriggered(false);
setShowAlert(false);

setDestination(dest);
setJourneyStarted(true);

calculateRoute(dest);

}



/* 🛣️ ROUTE */
function calculateRoute(dest){

const directionsService =
new window.google.maps.DirectionsService();

directionsService.route({
origin: currentLocation,
destination: dest,
travelMode: window.google.maps.TravelMode.DRIVING
},

(result,status)=>{

if(status==="OK"){

setDirections(result);

const leg = result.routes[0].legs[0];

setDistance(leg.distance.text);
setDuration(leg.duration.text);
setRemainingTime(leg.duration.text);

}

});

}



/* ❌ CLEAR */
function clearSearch(){
setSearchText("");
setDestination(null);
setDirections(null);
setJourneyStarted(false);
setRemainingTime("");
setAlertTriggered(false);
setShowAlert(false);
setShowStartPopup(false);

// stop sound if running
if(audioRef.current){
audioRef.current.pause();
audioRef.current.currentTime = 0;
}
}



return(

<LoadScript
googleMapsApiKey={process.env.REACT_APP_GOOGLE_MAPS_API_KEY}
libraries={["places"]}
>

<div className="app">


{/* 🚀 START POPUP */}
{showStartPopup && (
<div className="start-popup-overlay">
<div className="start-popup-box">
<h2>🚀 Journey Started!</h2>
<p>Tracking has begun. Sit back and relax.</p>
<button onClick={()=>setShowStartPopup(false)}>OK</button>
</div>
</div>
)}


{/* 🚨 ALERT UI */}
{showAlert && (
<div className="alert-overlay">
<div className="alert-box">
<h1>🚨 ARRIVING SOON!</h1>
<p>You are near your destination</p>

<button onClick={()=>{
setShowAlert(false);

// 🔊 stop sound
if(audioRef.current){
audioRef.current.pause();
audioRef.current.currentTime = 0;
}

}}>
OK
</button>

</div>
</div>
)}


{/* 🔍 SEARCH */}
<div className="search-bar">

<Autocomplete
onLoad={(ref)=>autoCompleteRef.current=ref}
onPlaceChanged={onPlaceChanged}
>

<div className="search-container">

<span className="search-icon">🔍</span>

<input
value={searchText}
onChange={(e)=>setSearchText(e.target.value)}
placeholder="Enter destination"
/>

{searchText && (
<span className="clear-btn" onClick={clearSearch}>✖</span>
)}

</div>

</Autocomplete>

</div>



{/* 🗺️ MAP */}
<div className="map">

<GoogleMap
mapContainerStyle={mapContainerStyle}
center={destination || animatedPosition}
zoom={14}
>

<Marker position={animatedPosition}/>

{destination && <Marker position={destination}/>}

{directions && <DirectionsRenderer directions={directions}/>}

</GoogleMap>

</div>



{/* ⚙️ PANEL */}
<div className="panel">

<h3>Alert Settings</h3>
<p>Select alert time</p>

{distance && <p>Distance: {distance}</p>}
{duration && <p>Time: {duration}</p>}

{journeyStarted && remainingTime && (
<p className="countdown">
Arriving in {remainingTime}
</p>
)}

<button
className={alertTime===5 ? "selected" : ""}
onClick={()=>setAlertTime(5)}
>
5 min
</button>

<button
className={alertTime===10 ? "selected" : ""}
onClick={()=>setAlertTime(10)}
>
10 min
</button>

<button
className={alertTime===15 ? "selected" : ""}
onClick={()=>setAlertTime(15)}
>
15 min
</button>

<br/>

<button
className={`start-btn ${
alertTime && destination ? "active" : "disabled"
}`}
onClick={()=>{
setJourneyStarted(true);
setShowStartPopup(true);
}}
disabled={!alertTime || !destination}
>
Start Journey
</button>

{journeyStarted && (
<p className="alert-msg">
Alert set for {alertTime} minutes before arrival
</p>
)}

</div>

</div>

</LoadScript>

);

}

export default App;