import React from 'react';
export class AppBoundary extends React.Component<{children:React.ReactNode},{failed:boolean}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?<div className="failure"><h1>Unable to display this view</h1><p>Your local backup remains on this device.</p><button onClick={()=>location.reload()}>Reload</button></div>:this.props.children;}
}
