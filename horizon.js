// A small printmaker's palette. Each row runs from the zenith down to the foreground.
const palettes = [
  ["#101628","#343257","#be6560","#ffae67","#fff1be","#955266","#663d53","#422d43","#241f30","#100f1c"],
  ["#283f54","#86b2bf","#ffcb91","#ffe3a0","#ffffed","#d48b68","#b56448","#833d30","#552728","#2c191d"],
  ["#170f1b","#57283a","#ee6431","#ffad49","#fff5bc","#c45028","#8f3421","#5a231d","#30161a","#120e14"]
];
const mix = (a,b,t) => a + (b-a)*t;
function palette(time) {
  const index = time < .5 ? 0 : 1;
  return palettes[index].map((hex,i) => {
    const channels = [1,3,5].map(n => Math.round(mix(
      parseInt(hex.slice(n,n+2),16), parseInt(palettes[index+1][i].slice(n,n+2),16), time*2-index)));
    return "rgb(" + channels.join(",") + ")";
  });
}

function generator(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}

function sky(ctx,w,h,colors,night) {
  const rand = generator(190);
  const gradient = ctx.createLinearGradient(0,0,0,h*.6);
  [0,.46,.865,1].forEach((stop,i) => gradient.addColorStop(stop,colors[i]));
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle = "#fff3de";
  for (let i=0; i<230; i++) {
    const x = rand()*w, y = rand()*h*.48;
    ctx.globalAlpha = night * (.15 + rand()*.8) * (1-y/(h*.5));
    const r = rand()**4 * 1.2 + .45;
    ctx.fillRect(x,y,r,r);
    if (i%19===0) {
      ctx.fillRect(x-2,y,5,.65);
      ctx.fillRect(x,y-2,.65,5);
    }
  }
  // Broken high clouds, swept horizontally by the wind.
  for(let i=0;i<28;i++) {
    const x = rand()*w, y = (.36+rand()*.21)*h;
    const length = (.025+rand()*.16)*w;
    ctx.fillStyle = i%3 ? colors[3] : colors[1];
    for(let j=0;j<18;j++) {
      const t=rand();
      ctx.globalAlpha = .035 + rand()*.085;
      ctx.beginPath();
      ctx.ellipse(x+length*t,y+rand()*h*.006,length*(.05+rand()*.26),.4+rand()*h*.002,0,0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.globalAlpha=1;
}

// Profiles are art-directed in normalized coordinates, with progressively finer strata.
const profiles = [
  [[0,.51],[.15,.53],[.22,.514],[.31,.572],[.36,.56],[.44,.601],[.56,.601],[.69,.545],[.72,.552],[.8,.505],[1,.52]],
  [[0,.45],[.09,.48],[.14,.55],[.196,.565],[.203,.513],[.214,.51],[.22,.487],[.252,.486],[.257,.53],[.27,.57],[.34,.599],[.48,.629],[.62,.615],[.697,.57],[.72,.566],[.73,.54],[.738,.5],[.755,.499],[.76,.549],[.77,.57],[.82,.57],[1,.45]],
  [[0,.4],[.051,.407],[.06,.458],[.069,.472],[.076,.52],[.12,.575],[.245,.64],[.36,.65],[.64,.67],[.78,.614],[.843,.55],[.854,.472],[.867,.47],[.872,.431],[.921,.427],[.928,.454],[.935,.449],[.94,.518],[1,.57]],
  [[0,.53],[.069,.592],[.077,.603],[.135,.633],[.26,.69],[.48,.72],[.78,.688],[.93,.609],[1,.58]],
  [[0,.675],[.09,.72],[.27,.81],[.44,.825],[.66,.795],[.81,.812],[.93,.742],[1,.711]]
];

function ridge(ctx,w,h,colors,layer) {
  const rand=generator(434+layer);
  const points=profiles[layer];
  const count=Math.ceil(w);
  const edge = new Float32Array(count+1);
  let part=1, noise=0;
  ctx.beginPath();
  ctx.moveTo(0,h);
  for(let i=0;i<=count;i++) {
    const u=i/count;
    while(points[part][0]<u) part++;
    const [x1,y1]=points[part-1], [x2,y2]=points[part];
    noise=noise*.9+(rand()-.5)*.003;
    edge[i]=h*(mix(y1,y2,(u-x1)/(x2-x1))+noise+.002*Math.sin(u*128+layer));
    ctx.lineTo(i,edge[i]);
  }
  ctx.lineTo(count,h);
  ctx.closePath();
  const wash=ctx.createLinearGradient(0,h*.48,0,h*.91);
  wash.addColorStop(0,colors[5+layer]);
  wash.addColorStop(1,colors[Math.min(9,6+layer)]);
  ctx.fillStyle=wash;
  ctx.fill();
  ctx.save();
  ctx.clip();
  for(let i=0;i<count*1.35;i++) {
    const x=Math.floor(rand()*count);
    const high=layer<3 && edge[x]<h*.57;
    const y=edge[x]+rand()**2*h*(high?.13:.26);
    const dx=(x<w*.5?1:-1)*(high?1+rand()*w*.009:rand()*w*.064);
    const dy=high?rand()*h*.075:rand()*h*.005;
    ctx.fillStyle=rand()<.5 ? colors[3] : colors[9];
    ctx.globalAlpha=rand()*(high?.19:.078);
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x+dx,y+dy);
    ctx.lineTo(x+(high?rand()*w*.006:0),y+rand()*h*.005);
    ctx.fill();
  }
  ctx.restore();
  if(layer<3) return;
  // Silhouetted blades in the near corners.
  ctx.strokeStyle=colors[5+layer];
  ctx.lineWidth=1;
  ctx.beginPath();
  for(let i=0;i<120;i++) {
    const x=Math.floor(rand()*count);
    const size=(rand()**3+.05)*Math.max(0,Math.abs(x/w-.5)-.25)*h*(layer===4?.28:.09);
    if(size<1) continue;
    for(let n=0;n<18;n++) {
      const dx=(rand()-.5)*size*1.8;
      ctx.moveTo(x,edge[x]+2);
      ctx.quadraticCurveTo(x+dx*.3,edge[x]-size*.6,x+dx,edge[x]-rand()*size);
    }
  }
  ctx.stroke();
}

function sun(ctx,w,h,colors,x,y,r) {
  const glow=ctx.createRadialGradient(x,y,0,x,y,r*3);
  glow.addColorStop(0,"#ffde88aa");
  glow.addColorStop(.47,"#ff974340");
  glow.addColorStop(1,"#ff873400");
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,w,h);
  const disk=ctx.createLinearGradient(0,y-r,0,y+r);
  disk.addColorStop(0,colors[4]);
  disk.addColorStop(.57,colors[3]);
  disk.addColorStop(1,colors[2]);
  ctx.fillStyle=disk;
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}

// A pair of short trails only appears on the return journey.
// Their position follows the scroll, including when the visitor turns back.
function meteors(ctx, w, h, progress) {
  ctx.save();
  for (const [start, x, y, span] of [[.56, .82, .055, .25], [.71, .39, .09, .16]]) {
    const t = (progress - start) / .21;
    if (t <= 0 || t >= 1) continue;
    const headX = w * (x - t * span);
    const headY = h * (y + t * .16);
    const tailX = headX + span * w * .45;
    const tailY = headY - .072 * h;
    ctx.globalAlpha = Math.sin(t * Math.PI) ** 2;
    const trail = ctx.createLinearGradient(headX, headY, tailX, tailY);
    trail.addColorStop(0, "#fff6d7");
    trail.addColorStop(1, "rgba(255,205,148,0)");
    ctx.strokeStyle = trail;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(headX, headY);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
    ctx.fillStyle = "#fffde4";
    ctx.shadowColor = "#ffcf93";
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.arc(headX, headY, 1.8, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

// Cache the expensive pen strokes. Only translation and light change while scrolling.
export function landscape(w,h,evening) {
  const colors=palette(evening ? 0 : 1);
  const ratio = Math.min(1.25, Math.sqrt(1900000 / (w*h)));
  function plate(draw) {
    const sheet=document.createElement("canvas");
    sheet.width=Math.ceil(w*ratio);
    sheet.height=Math.ceil(h*ratio);
    const ctx=sheet.getContext("2d");
    ctx.scale(ratio,ratio);
    draw(ctx);
    return sheet;
  }
  const background=plate(ctx=>sky(ctx,w,h,colors,1));
  const hills=profiles.map((_,i)=>plate(ctx=>ridge(ctx,w,h,colors,i)));
  const grain=document.createElement("canvas");
  grain.width=grain.height=160;
  const brush=grain.getContext("2d");
  const rand=generator(791);
  const tile=brush.createImageData(160,160);
  for(let i=0;i<tile.data.length;i+=4) {
    tile.data[i]=tile.data[i+1]=tile.data[i+2]=rand()<.5 ? 255 : 0;
    tile.data[i+3]=rand()*12;
  }
  brush.putImageData(tile,0,0);
  let texture;
  return function paint(ctx,approach,travel) {
    ctx.drawImage(background,0,0,w,h);
    if (evening) meteors(ctx, w, h, 1 - travel);
    const r0=Math.min(w*.17,h*.138);
    const r=r0*(Math.hypot(w,h)*.58/r0)**approach;
    sun(ctx,w,h,colors,w*.5,h*(.596-.096*approach),r);
    hills.forEach((sheet,i)=>{
      // Hold the trail under the rolling weed until it leaves the frame.
      const exit = Math.max(0, (approach-.84)/.16);
      const drop = i < 3 ? approach * .72 + exit * .28 : exit * exit * (3 - 2 * exit);
      const scale=1.04+approach*(.16+i*.11)+.05*travel;
      const dx=(.5-travel)*.009*w*i;
      const dy=h*(drop*(.59+i*.064)-(i<3?.6:.80)*(scale-1));
      ctx.drawImage(sheet,(1-scale)*w/2+dx,dy,w*scale,h*scale);
    });
    texture ??= ctx.createPattern(grain,"repeat");
    ctx.fillStyle=texture;
    ctx.fillRect(0,0,w,h);
  };
}

export function printSky(canvas,time,w=canvas.width,h=canvas.height) {
  const ctx=canvas.getContext("2d");
  const colors=palette(time);
  sky(ctx,w,h,colors,Math.abs(time-.5)*2);
  sun(ctx,w,h,colors,w*(.12+.76*time),h*(.56-.31*Math.sin(time*Math.PI)),Math.min(w,h)*.136);
  profiles.forEach((_,i)=>ridge(ctx,w,h,colors,i));
}
