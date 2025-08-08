export function calcGain(completed=true){ return completed ? 5 : 1 }
export function nextLevel(points:number){ return Math.floor(points/50)+1 }