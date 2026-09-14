import React, { useEffect, useRef, useCallback } from "react";
import * as THREE from "three";

// --- GLSL NOISE FUNCTIONS ---
const noiseFunctions = `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
    const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
    const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy) );
    vec3 x0 = v - i + dot(i, C.xxx) ;
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min( g.xyz, l.zxy );
    vec3 i2 = max( g.xyz, l.zxy );
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute( permute( permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
    float n_ = 0.142857142857;
    vec3  ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_ );
    vec4 x = x_ *ns.x + ns.yyyy;
    vec4 y = y_ *ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4( x.xy, y.xy );
    vec4 b1 = vec4( x.zw, y.zw );
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
    vec3 p0 = vec3(a0.xy,h.x);
    vec3 p1 = vec3(a0.zw,h.y);
    vec3 p2 = vec3(a1.xy,h.z);
    vec3 p3 = vec3(a1.zw,h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
}

float fbm(vec3 p) {
    float total = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 3; i++) { 
        total += snoise(p * frequency) * amplitude;
        amplitude *= 0.5;
        frequency *= 2.0;
    }
    return total;
}
`;

export default function Blob({
  agentState = null,
  getInputVolume = null,
  size = 500,
  className = "",
  colors // not used organically anymore as the shader utilizes complex tri-colors
}) {
  const mountRef = useRef(null);
  const getInRef = useRef(getInputVolume);
  const stateRef = useRef(agentState);
  const colorsRef = useRef(colors && colors[0] ? colors[0] : "#3b82f6");
  
  useEffect(() => { getInRef.current = getInputVolume; }, [getInputVolume]);
  useEffect(() => { stateRef.current = agentState; }, [agentState]);
  useEffect(() => { 
    if (colors && colors[0]) colorsRef.current = colors[0]; 
  }, [colors]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const W = el.clientWidth;
    const H = el.clientHeight;

    const params = {
        timeScale: 0.78,
        rotationSpeedX: 0.002, 
        rotationSpeedY: 0.005,
        plasmaScale: 0.1404,
        plasmaBrightness: 1.31,
        voidThreshold: 0.072,
        colorDeep: 0x001433,
        colorMid: 0x0084ff,
        colorBright: 0x00ffe1,
        shellColor: 0x0066ff,
        shellOpacity: 0.41
    };

    const scene = new THREE.Scene();
    scene.background = null; 

    // Field of view handles responsiveness based on div size
    const camera = new THREE.PerspectiveCamera(75, W / H, 0.1, 100);
    camera.position.z = 2.4;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9; 
    el.appendChild(renderer.domElement);

    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // --- ORBITAL RINGS ---
    const ringGroup = new THREE.Group();
    scene.add(ringGroup);

    const createRing = (radius, color, rotationX, rotationY, opacity) => {
        const geometry = new THREE.TorusGeometry(radius, 0.015, 16, 100);
        const material = new THREE.MeshBasicMaterial({ 
            color, 
            transparent: true, 
            opacity,
            side: THREE.DoubleSide
        });
        const ring = new THREE.Mesh(geometry, material);
        ring.rotation.x = rotationX;
        ring.rotation.y = rotationY;
        ringGroup.add(ring);
        return ring;
    };

    const ring1 = createRing(1.3, 0x00ffe1, Math.PI / 2.5, 0, 0.8);
    const ring2 = createRing(1.5, 0x3b82f6, -Math.PI / 3, 0.5, 0.6);
    const ring3 = createRing(1.4, 0x00ffe1, 0.2, 0.8, 0.5);
    const ring4 = createRing(1.6, 0xec4899, Math.PI / 4, Math.PI / 4, 0.5);

    const pointLight = new THREE.PointLight(0x0088ff, 2.0, 10);
    mainGroup.add(pointLight);

    const shellGeo = new THREE.SphereGeometry(1.0, 64, 64);
    
    // Inject mic reactivity so the glass shell directly pulsates with voice
    const shellShader = {
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            uniform float uInputVol;
            uniform float uTime;
            
            ${noiseFunctions}
            
            void main() {
                vNormal = normalize(normalMatrix * normal);
                vec3 pos = position;
                
                // Mic expansion logic
                if(uInputVol > 0.0) {
                   float n = snoise(pos * 3.5 + uTime * 2.0);
                   pos += normal * (n * uInputVol * 0.15); 
                }
                
                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                vViewPosition = -mvPosition.xyz;
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            uniform vec3 uColor;
            uniform float uOpacity;
            uniform float uInputVol;
            
            void main() {
                float fresnel = pow(1.0 - dot(normalize(vNormal), normalize(vViewPosition)), 2.5);
                gl_FragColor = vec4(uColor, (fresnel * uOpacity) + (uInputVol * 0.1));
            }
        `
    };

    const shellBackMat = new THREE.ShaderMaterial({
        vertexShader: shellShader.vertexShader,
        fragmentShader: shellShader.fragmentShader,
        uniforms: { 
            uColor: { value: new THREE.Color(0x000055) }, 
            uOpacity: { value: 0.3 },
            uInputVol: { value: 0 },
            uTime: { value: 0 }
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
    });

    const shellFrontMat = new THREE.ShaderMaterial({
        vertexShader: shellShader.vertexShader,
        fragmentShader: shellShader.fragmentShader,
        uniforms: { 
            uColor: { value: new THREE.Color(params.shellColor) }, 
            uOpacity: { value: params.shellOpacity },
            uInputVol: { value: 0 },
            uTime: { value: 0 }
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
        depthWrite: false
    });

    mainGroup.add(new THREE.Mesh(shellGeo, shellBackMat));
    mainGroup.add(new THREE.Mesh(shellGeo, shellFrontMat));

    const plasmaGeo = new THREE.SphereGeometry(0.998, 128, 128); 
    const plasmaMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uScale: { value: params.plasmaScale },
            uBrightness: { value: params.plasmaBrightness },
            uThreshold: { value: params.voidThreshold },
            uColorDeep: { value: new THREE.Color(params.colorDeep) },
            uColorMid: { value: new THREE.Color(params.colorMid) },
            uColorBright: { value: new THREE.Color(params.colorBright) },
            uInputVol: { value: 0 }
        },
        vertexShader: `
            varying vec3 vPosition;
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            uniform float uInputVol;
            uniform float uTime;
            
            ${noiseFunctions}

            void main() {
                vNormal = normalize(normalMatrix * normal);
                
                vec3 pos = position;
                if(uInputVol > 0.0) {
                   float n = snoise(pos * 3.5 + uTime * 2.1);
                   pos += normal * (n * uInputVol * 0.15); 
                }
                
                vPosition = pos;
                
                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                vViewPosition = -mvPosition.xyz; 
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uScale;
            uniform float uBrightness;
            uniform float uThreshold;
            uniform vec3 uColorDeep;
            uniform vec3 uColorMid;
            uniform vec3 uColorBright;
            uniform float uInputVol;

            varying vec3 vPosition;
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            
            ${noiseFunctions}

            void main() {
                vec3 p = vPosition * uScale; 
                
                vec3 q = vec3(
                    fbm(p + vec3(0.0, uTime * 0.05, 0.0)),
                    fbm(p + vec3(5.2, 1.3, 2.8) + uTime * 0.05),
                    fbm(p + vec3(2.2, 8.4, 0.5) - uTime * 0.02)
                );
                
                float density = fbm(p + 2.0 * q);
                float t = (density + 0.4) * 0.8;
                
                // Mic volume directly alters gas density/voids inside the orb!
                float dynamicThresh = uThreshold - (uInputVol * 0.2); 
                float alpha = smoothstep(dynamicThresh, 0.7, t);

                vec3 cWhite = vec3(1.0, 1.0, 1.0);
                
                vec3 color = mix(uColorDeep, uColorMid, smoothstep(dynamicThresh, 0.5, t));
                color = mix(color, uColorBright, smoothstep(0.5, 0.8, t));
                color = mix(color, cWhite, smoothstep(0.8, 1.0, t));

                float facing = dot(normalize(vNormal), normalize(vViewPosition));
                float depthFactor = (facing + 1.0) * 0.5;
                float finalAlpha = alpha * (0.02 + 0.98 * depthFactor);
                
                // Audio brightness burst
                float dynamicBright = uBrightness + (uInputVol * 1.5);
                gl_FragColor = vec4(color * dynamicBright, finalAlpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    const plasmaMesh = new THREE.Mesh(plasmaGeo, plasmaMat);
    mainGroup.add(plasmaMesh);

    const pCount = 600; 
    const pPos = new Float32Array(pCount * 3);
    const pSizes = new Float32Array(pCount);
    const sphereRadius = 0.95;

    for(let i = 0; i < pCount; i++) {
        const r = sphereRadius * Math.cbrt(Math.random());
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        
        pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        pPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        pPos[i * 3 + 2] = r * Math.cos(phi);
        
        pSizes[i] = Math.random();
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSizes, 1));

    const pMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uColor: { value: new THREE.Color(0xffffff) },
            uInputVol: { value: 0 }
        },
        vertexShader: `
            uniform float uTime;
            uniform float uInputVol;
            attribute float aSize;
            varying float vAlpha;
            
            void main() {
                vec3 pos = position;
                // Particles push outwards dynamically to speech!
                pos.y += sin(uTime * 0.2 + pos.x) * 0.02;
                pos.x += cos(uTime * 0.15 + pos.z) * 0.02;
                pos += normalize(pos) * (uInputVol * 0.15);

                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                gl_Position = projectionMatrix * mvPosition;
                
                float baseSize = 8.0 * aSize + 4.0 + (uInputVol * 15.0);
                gl_PointSize = baseSize * (1.0 / -mvPosition.z);
                
                vAlpha = 0.8 + 0.2 * sin(uTime + aSize * 10.0);
            }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            varying float vAlpha;
            void main() {
                vec2 uv = gl_PointCoord - vec2(0.5);
                float dist = length(uv);
                if(dist > 0.5) discard;
                
                float glow = 1.0 - (dist * 2.0);
                glow = pow(glow, 1.8);
                
                gl_FragColor = vec4(uColor, glow * vAlpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const particles = new THREE.Points(pGeo, pMat);
    mainGroup.add(particles);

    const clock = new THREE.Clock();
    let rafId;

    let smoothVol = 0;
    
    const targetColor = new THREE.Color();
    const targetDeep = new THREE.Color();
    const targetBright = new THREE.Color();
    const tempHsl = { h: 0, s: 0, l: 0 };

    function animate() {
        rafId = requestAnimationFrame(animate);
        const dt = clock.getDelta();
        const t = clock.getElapsedTime();

        const rawVol = getInRef.current ? getInRef.current() : 0;
        smoothVol += (rawVol - smoothVol) * (1 - Math.pow(0.01, dt));
        
        let stateSpeedBonus = 1.0;
        if(stateRef.current === "listening") stateSpeedBonus = 2.5;
        
        const animatedTime = t * params.timeScale * stateSpeedBonus;

        // Force a robust update of the color
        targetColor.set(colorsRef.current);
        targetColor.getHSL(tempHsl);
        targetDeep.setHSL(tempHsl.h, tempHsl.s, Math.max(0, tempHsl.l - 0.4));
        targetBright.setHSL(tempHsl.h, tempHsl.s, Math.min(1, tempHsl.l + 0.3));

        // Use .copy instead of .lerp to guarantee immediate change
        plasmaMat.uniforms.uColorMid.value.copy(targetColor);
        plasmaMat.uniforms.uColorDeep.value.copy(targetDeep);
        plasmaMat.uniforms.uColorBright.value.copy(targetBright);
        shellFrontMat.uniforms.uColor.value.copy(targetColor);
        shellBackMat.uniforms.uColor.value.copy(targetDeep);

        plasmaMat.uniforms.uTime.value = animatedTime; 
        plasmaMat.uniforms.uInputVol.value = smoothVol;
        
        pMat.uniforms.uTime.value = animatedTime;
        pMat.uniforms.uInputVol.value = smoothVol;
        
        shellFrontMat.uniforms.uTime.value = animatedTime;
        shellFrontMat.uniforms.uInputVol.value = smoothVol;
        shellBackMat.uniforms.uTime.value = animatedTime;
        shellBackMat.uniforms.uInputVol.value = smoothVol;

        // Animate Rings
        ring1.rotation.x += 0.004 * stateSpeedBonus;
        ring1.rotation.y += 0.005 * stateSpeedBonus;
        
        ring2.rotation.x -= 0.003 * stateSpeedBonus;
        ring2.rotation.y -= 0.004 * stateSpeedBonus;
        
        ring3.rotation.y += 0.006 * stateSpeedBonus;
        ring3.rotation.z += 0.003 * stateSpeedBonus;
        
        ring4.rotation.x -= 0.005 * stateSpeedBonus;
        ring4.rotation.z -= 0.004 * stateSpeedBonus;
        
        // Orbital scaling based on volume
        const ringScale = 1 + smoothVol * 0.1;
        ringGroup.scale.set(ringScale, ringScale, ringScale);

        plasmaMesh.rotation.y = t * 0.08 * stateSpeedBonus;
        
        mainGroup.rotation.x += params.rotationSpeedX * stateSpeedBonus;
        mainGroup.rotation.y += params.rotationSpeedY * stateSpeedBonus;

        renderer.render(scene, camera);
    }

    animate();

    const ro = new ResizeObserver(() => {
        if (!el) return;
        const w = el.clientWidth;
        const h = el.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    });
    ro.observe(el);

    return () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        renderer.dispose();
        shellGeo.dispose();
        plasmaGeo.dispose();
        pGeo.dispose();
        shellBackMat.dispose();
        shellFrontMat.dispose();
        plasmaMat.dispose();
        pMat.dispose();
        if (el && el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []); 

  return (
    <div
      ref={mountRef}
      className={className}
      style={{ width: size, height: size, borderRadius: "50%", overflow: "hidden" }}
    />
  );
}
