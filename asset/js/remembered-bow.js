(function (ns) {
  'use strict';
  ns.rememberedBow = function (ctx) {
    const { root, get: byId } = ctx;
    const T = ctx.three;

    const input = byId('distance');
    const canvas = byId('model');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let stopped = false;
    let context;
    let lastVoice;
    let view;
    const fundamental = () => 196 * (stopped ? 2 ** (2 / 12) : 1);
    const gap = () => +input.value / 100;
    function partials() {
      const x = gap();
      return [.65, .1 + .62 * (1 - x), .08 + .58 * Math.sin(x * Math.PI) ** 2, .04 + .65 * x * x];
    }
    function describe() {
      byId('physics').textContent = (stopped ? ns.t('arStopped', 'Stopped') : ns.t('arOpen', 'Open')) + ' · ' + fundamental().toFixed(1) + ' Hz';
      input.setAttribute('aria-valuetext', ns.fill(ns.t('arGap', '{value}% of the modelled gap'), {value: input.value}));
    }
    async function strike() {
      view?.strike();
      try {
        context ??= new AudioContext();
        if (context.state !== 'running') await context.resume();
        const t = context.currentTime;
        if (lastVoice) {
          lastVoice.gain.cancelScheduledValues(t);
          lastVoice.gain.setTargetAtTime(0,t,.016);
        }
        const out = context.createGain();
        lastVoice = out;
        out.connect(context.destination);
        out.gain.setValueAtTime(0,t);
        out.gain.linearRampToValueAtTime(.19,t+.005);
        out.gain.exponentialRampToValueAtTime(.0001,t+1.4);
        partials().forEach((weight,i) => {
          const o = context.createOscillator();
          const amp = context.createGain();
          amp.gain.setValueAtTime(weight,t);
          amp.gain.exponentialRampToValueAtTime(.001,t+2.6-i*.43);
          o.frequency.value = fundamental() * (i+1);
          o.connect(amp).connect(out);
          o.onended = () => { amp.disconnect(); o.disconnect(); if (!i) out.disconnect(); };
          o.start(t);
          o.stop(t+1.45);
        });
      } catch {
        byId('physics').textContent = ns.t('arSoundUnavailable', 'Sound unavailable') + ' · ' + fundamental().toFixed(1) + ' Hz';
      }
    }
    function explore(part) {
      ctx.question(part);
    }
    function stopString(value) {
      explore('pitch');
      stopped = value;
      byId('open-string').setAttribute('aria-pressed', !value);
      byId('stop-string').setAttribute('aria-pressed', value);
      describe();
      view?.update();
      strike();
    }
    byId('open-string').onclick = () => stopString(false);
    byId('stop-string').onclick = () => stopString(true);
    byId('stop-pin').onclick = () => stopString(!stopped);
    byId('gourd-pin').onclick = () => {
      explore('resonance');
      input.value = gap() < .5 ? 90 : 10;
      describe();
      view?.update();
      strike();
    };
    function strikeAndSearch() {
      explore('gesture');
      strike();
    }
    byId('strike').onclick = strike;
    byId('string-pin').onclick = strikeAndSearch;
    input.oninput = () => { describe(); view?.update(); };
    input.onchange = () => { explore('resonance'); strike(); };
    describe();

    // Seeded surface detail keeps the grain fixed as the visitor turns the instrument.
    function finish(kind) {
      let seed = 116;
      function random() {
        seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
        return seed / 4294967296;
      }
      const pixels = document.createElement('canvas');
      pixels.width = 1024;
      pixels.height = 512;
      const c = pixels.getContext('2d');
      const gourd = kind === 'gourd';
      c.fillStyle = gourd ? ns.cssColor('--rv-ar-wood', 'peru') : ns.cssColor('--rv-ar-shell', 'burlywood');
      c.fillRect(0,0,1024,512);
      // Fine grain sits over a much coarser layer of mottling.
      for (let i=0;i<1300;i++) {
        const x=random()*1024, y=random()*512;
        const r=2+random()*54;
        const wash=c.createRadialGradient(x,y,0,x,y,r);
        wash.addColorStop(0, random()<.48 ? 'rgba(255,215,119,.24)' : 'rgba(61,23,11,.34)');
        wash.addColorStop(1,'rgba(125,60,10,0)');
        c.fillStyle=wash;
        c.fillRect(x-r,y-r,r*2,r*2);
      }
      for(let i=0;i<2100;i++) {
        const y = random()*512, x=random()*1024;
        c.beginPath();
        c.moveTo(x,y);
        if(gourd) c.bezierCurveTo(x-3,y+10,x+6,y+24,x+4,y+random()*57);
        else c.bezierCurveTo(x+55,y+random()*17,x+107,y-8,x+random()*500,y+1);
        c.lineWidth=.25+random()*1.25;
        c.strokeStyle=random()<.6?'rgba(54,24,9,.19)':'rgba(255,218,148,.22)';
        c.stroke();
      }
      if (gourd) for(let i=0;i<9000;i++) {
        c.fillStyle=random()<.65?'rgba(60,21,6,.24)':'rgba(255,228,167,.25)';
        c.fillRect(random()*1024,random()*512,1+random()*2,1+random()*1.7);
      }
      const map=new T.CanvasTexture(pixels);
      map.colorSpace=T.SRGBColorSpace;
      map.wrapS=map.wrapT=T.RepeatWrapping;
      return new T.MeshStandardMaterial({map, roughness:gourd ? .59 : .77,bumpMap:map,bumpScale:gourd ? .012 : .006});
    }

    function createStudy() {
      const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
      renderer.setPixelRatio(Math.min(2,devicePixelRatio));
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.18;
      const scene=new T.Scene();
      const camera=new T.OrthographicCamera(-6,6,3,-3,.01,80);
      camera.position.set(0,0,16);
      const object=new T.Group();
      scene.add(object);
      const vec=(x,y,z=0)=>new T.Vector3(x,y,z);
      const wood=finish('wood');
      const skin=finish('gourd');
      const material=colour=>new T.MeshStandardMaterial({color:colour,roughness:.8});
      const cord=material(0x6d3d21), binding=material(0xd5a159), bone=material(0xffdf9a);
      const gold = new T.MeshBasicMaterial({color:0xffdc8a});
      const length=4.8, brace=2.43;
      const rail=x=>vec(x,-.86+1.56*(1-(x/length)**2),.04*Math.sin(x*1.3));
      const wire=x=>vec(x,-.86,.02);
      const end=()=>stopped?(brace+length)/2**(2/12)-length:brace;
      function mesh(geo,mat,parent=object) {
        const m=new T.Mesh(geo,mat);
        parent.add(m);return m;
      }
      function line(points,r,mat,segments=40,parent=object) {
        return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,10,false),mat,parent);
      }
      const stave=Array.from({length:41},(_,i)=>rail((i/20-1)*length));
      line(stave,.099,wood,120);
      for (const sign of [-1,1]) {
        const cap=mesh(new T.SphereGeometry(.102,22,16),wood);
        cap.position.copy(rail(sign*length));
        for(let i=0;i<10;i++) {
          const at=sign*(length-.052-i*.032);
          const ring=mesh(new T.TorusGeometry(.102,.018,8,24),i%4?cord:binding);
          ring.position.copy(rail(at));
          ring.quaternion.setFromUnitVectors(vec(0,0,1),rail(at+.01).sub(rail(at-.01)).normalize());
        }
      }
      const contact=rail(brace);
      const gourd=new T.Group();
      object.add(gourd);
      gourd.position.copy(contact);
      gourd.rotation.z=-.29;
      // A hollow shell with a continuous cut lip, tied to the stave at the base.
      const profile=[[.015,.08],[.18,.096],[.42,.156],[.62,.26],[.78,.41],[.925,.64],[.982,.87],[.975,1.08],[.91,1.29],[.785,1.48],[.64,1.62],[.585,1.65]];
      const shape=profile.map(([x,y])=>new T.Vector2(x,y));
      const contour=new T.SplineCurve(shape).getPoints(64);
      mesh(new T.LatheGeometry(contour,96),skin,gourd);
      const inner=contour.map(p=>new T.Vector2(Math.max(.001,p.x-.044),p.y+.008)).reverse();
      const lining=material(0x733313);lining.side=T.DoubleSide;
      mesh(new T.LatheGeometry(inner,96),lining,gourd);
      const lip=mesh(new T.TorusGeometry(.564,.031,14,100),binding,gourd);
      lip.rotation.x=Math.PI/2;
      lip.position.y=1.65;
      for(let i=0;i<3;i++) {
        const x=brace+(i-1)*.044;
        line([vec(x,contact.y+.18,.034),vec(x,contact.y-.01,.133),vec(x,-.87,.054),vec(x,-.88,-.012),vec(x,contact.y,-.122),vec(x,contact.y+.18,-.043)],.016,i===1?binding:cord,52);
      }
      for(let i=0;i<9;i++){
        const ring=mesh(new T.TorusGeometry(.075,.014,7,24),i%3?binding:cord);
        ring.rotation.x=Math.PI/2;
        ring.position.set(brace,-.83+i*.027,.02);
      }
      line([wire(brace),wire(length)],.014,bone,6);
      const segment=mesh(new T.CylinderGeometry(.015,.015,1,10),bone);
      segment.rotation.z=Math.PI/2;
      const stop=mesh(new T.TorusGeometry(.086,.024,12,48),gold);
      const rod=new T.Group();
      object.add(rod);
      const beater=mesh(new T.CylinderGeometry(.032,.057,2.95,20),wood,rod);
      beater.position.y=-1.42;
      rod.position.set(-1.6,-.84,.12);
      rod.rotation.z=-1.12;
      rod.rotation.x=-.24;
      const vector=vec(0,0,0);
      const animatedString=mesh(new T.BufferGeometry(),gold);
      const divisions=80, sides=6;
      const positions=new T.BufferAttribute(new Float32Array((divisions+1)*sides*3),3);
      const faces=[];
      for(let i=0;i<divisions;i++)for(let j=0;j<sides;j++){
        const a=i*sides+j,b=i*sides+(j+1)%sides;
        faces.push(a,b,a+sides,b,b+sides,a+sides);
      }
      animatedString.geometry.setAttribute('position',positions);
      animatedString.geometry.setIndex(faces);
      animatedString.frustumCulled=false;
      function deform(time) {
        const t=time/1000;
        const swing = reduced.matches ? 0 : .16*Math.exp(-3.3*t)*Math.sin(t*29*fundamental()/196);
        const distance=end()+length;
        for(let i=0;i<=divisions;i++){
          const u=i/divisions;
          for(let j=0;j<sides;j++){
            const angle=j/sides*Math.PI*2;
            positions.setXYZ(i*sides+j,-length+distance*u,-.86+swing*Math.sin(u*Math.PI)+.014*Math.cos(angle),.02+.014*Math.sin(angle));
          }
        }
        positions.needsUpdate=true;
        rod.rotation.z=-1.12+(reduced.matches?0:.26*Math.exp(-10*t)*Math.sin(t*17));
        rod.position.y=-1.02+(reduced.matches?0:.16*Math.exp(-11*t));
      }
      scene.add(new T.HemisphereLight(0xfff3d4,0x74554b,1.22));
      function light(x,y,z,color,intensity) {
        const l=new T.DirectionalLight(color,intensity);
        l.position.set(x,y,z);scene.add(l);
      }
      light(-3,6,4,0xffebc6,2.45);light(2,2,-3,0xffdb98,3.3);light(4,0,4,0xb8e4ed,.74);
      let angle=-.23, tilt=.27, zoom=1, start=-3000, frame;
      let width=1,height=1;
      const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
      function tag(id,v,offset) {
        const target=byId(id);
        vector.copy(v);
        object.localToWorld(vector);
        vector.project(camera);
        const x=(vector.x+1)*width/2,y=(1-vector.y)*height/2;
        const margin=target.offsetWidth/2+6;
        target.style.left=clamp(x,margin,width-margin)+'px';
        target.style.top=clamp(y+offset,4,height-34)+'px';
        target.style.visibility=x<0||x>width||y<0||y>height||Math.abs(Math.cos(angle))<.32?'hidden':'visible';
      }
      function draw(now) {
        frame=0;
        const elapsed=Math.max(0,now-start);
        object.rotation.set(tilt,angle,.17,'YXZ');
        object.position.y=-.12;
        camera.zoom=zoom;
        camera.updateProjectionMatrix();
        gourd.rotation.x=.50+(gap()-.34)*.34;
        segment.visible=stop.visible=stopped;
        segment.position.copy(wire((end()+brace)/2));
        segment.scale.y=Math.max(.001,brace-end());
        stop.position.copy(wire(end()));
        deform(elapsed);
        renderer.render(scene,camera);
        tag('string-pin',wire(-3.54),25);
        tag('stop-pin',wire((brace+length)/2**(2/12)-length),25);
        tag('gourd-pin',vec(0,1.63,-.52).applyMatrix4(gourd.matrix),-54);
        if(elapsed<1200&&!reduced.matches)update();
      }
      function update() { if(!frame)frame=requestAnimationFrame(draw); }
      new ResizeObserver(()=>{
        width=canvas.clientWidth;height=canvas.clientHeight;
        if (!width || !height) return;
        const half=Math.max(5.85,3.6*width/height);
        camera.right=half;camera.left=-half;camera.top=half*height/width;camera.bottom=-camera.top;
        renderer.setSize(width,height,false);
        update();
      }).observe(canvas);
      function magnify(step) {
        zoom=clamp(zoom*step,.7,2.75);
        byId('near').disabled=zoom>=2.75;
        byId('far').disabled=zoom<=.7;
        update();
      }
      function reset() { angle=-.23;tilt=.27;zoom=1;magnify(1); }
      byId('near').onclick=()=>magnify(1.22);
      byId('far').onclick=()=>magnify(1/1.22);
      byId('home-bow').onclick=reset;
      canvas.addEventListener('keydown',e=>{
        switch(e.key){
          case 'ArrowLeft':angle-=.14;break;
          case 'ArrowRight':angle+=.14;break;
          case 'ArrowUp':tilt+=.14;break;
          case 'ArrowDown':tilt-=.14;break;
          case '+':case '=':magnify(1.22);break;
          case '-':magnify(1/1.22);break;
          case '0':reset();break;
          case ' ':strikeAndSearch();break;
          default:return;
        }
        e.preventDefault();update();
      });
      const contacts=new Map();
      const ray = new T.Raycaster();
      const aim = new T.Vector2();
      function tap(e) {
        const bounds = canvas.getBoundingClientRect();
        aim.set(2*(e.clientX-bounds.left)/bounds.width-1,1-2*(e.clientY-bounds.top)/bounds.height);
        ray.setFromCamera(aim,camera);
        if(ray.intersectObject(gourd,true).length) { byId('gourd-pin').click(); return; }
        const a=wire(-length).applyMatrix4(object.matrixWorld).project(camera);
        const b=wire(length).applyMatrix4(object.matrixWorld).project(camera);
        const pixel = p => vec(p.x*width/2,p.y*height/2,0);
        const wirePath=new T.Line3(pixel(a),pixel(b));
        const pointer=pixel(aim);
        if (ray.intersectObject(rod,true).length) { strikeAndSearch(); return; }
        if (wirePath.closestPointToPoint(pointer,true,vec(0,0)).distanceTo(pointer)<16) {
          const stopAt=wire((brace+length)/2**(2/12)-length).applyMatrix4(object.matrixWorld).project(camera);
          if (pixel(stopAt).distanceTo(pointer)<16) stopString(!stopped);
          else strikeAndSearch();
        }
      }
      const spacing=()=>{const [a,b]=[...contacts.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
      canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId);
        contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,distance:0});
        if(contacts.size>1)for(const p of contacts.values())p.distance=Infinity;
      };
      canvas.onpointermove=e=>{
        const p=contacts.get(e.pointerId);
        if(!p)return;
        const before=contacts.size===2?spacing():0;
        const dx=e.clientX-p.x,dy=e.clientY-p.y;
        p.distance+=Math.hypot(dx,dy);
        p.x=e.clientX;p.y=e.clientY;
        if(before>0)magnify(spacing()/before);
        else if(contacts.size===1){angle+=dx*.009;tilt+=dy*.009;update();}
      };
      canvas.onpointerup=e=>{
        if(contacts.get(e.pointerId)?.distance<5)tap(e);
        contacts.delete(e.pointerId);
      };
      canvas.onlostpointercapture=canvas.onpointercancel=e=>contacts.delete(e.pointerId);
      canvas.ondblclick=reset;
      canvas.addEventListener('wheel',e=>{
        if(document.activeElement!==canvas)return;
        e.preventDefault();magnify(Math.exp(-e.deltaY*.0015));
      },{passive:false});
      return {update,strike(){start=performance.now();update();}};
    }
    function flatView() {
      canvas.hidden=true;
      byId('still').hidden=false;
      byId('orientation').textContent=ns.t('arStillViewChooseAQuestionOr', 'Still view · Choose a question or try the sound controls.');
      root.querySelectorAll('.studio .hot,.studio .tools').forEach(el=>el.hidden=true);
    }
    try {
      if (T && window.WebGL2RenderingContext) view = createStudy();
      else flatView();
    } catch (error) {
      window.console.warn('Using the still view.', error);
      flatView();
    }
    canvas.addEventListener('webglcontextlost',flatView);
  };
})(window.RV);
