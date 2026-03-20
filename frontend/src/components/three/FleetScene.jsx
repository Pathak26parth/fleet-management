import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function FleetScene({ vehicleCount = 5, className = '' }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(0, 8, 15);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0x88aaff, 1.2);
    directionalLight.position.set(5, 10, 7);
    scene.add(directionalLight);

    const pointLight = new THREE.PointLight(0x3b82f6, 1.5, 30);
    pointLight.position.set(-5, 5, 5);
    scene.add(pointLight);

    // Ground grid
    const gridHelper = new THREE.GridHelper(20, 20, 0x1e3a5f, 0x0f1b2d);
    gridHelper.position.y = -0.5;
    scene.add(gridHelper);

    // Create truck-like vehicles
    const vehicles = [];
    const truckColors = [0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0x06b6d4, 0xef4444];

    for (let i = 0; i < Math.min(vehicleCount, 8); i++) {
      const group = new THREE.Group();

      // Truck body
      const bodyGeometry = new THREE.BoxGeometry(1.2, 0.8, 2.5);
      const bodyMaterial = new THREE.MeshPhongMaterial({
        color: truckColors[i % truckColors.length],
        shininess: 80,
        transparent: true,
        opacity: 0.9,
      });
      const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
      body.position.y = 0.4;
      group.add(body);

      // Cabin
      const cabinGeometry = new THREE.BoxGeometry(1.1, 0.6, 0.8);
      const cabinMaterial = new THREE.MeshPhongMaterial({
        color: truckColors[i % truckColors.length],
        shininess: 100,
        transparent: true,
        opacity: 0.85,
      });
      const cabin = new THREE.Mesh(cabinGeometry, cabinMaterial);
      cabin.position.set(0, 0.7, -1.2);
      group.add(cabin);

      // Windshield
      const windshieldGeometry = new THREE.BoxGeometry(0.9, 0.35, 0.05);
      const windshieldMaterial = new THREE.MeshPhongMaterial({
        color: 0x88ccff,
        shininess: 200,
        transparent: true,
        opacity: 0.5,
      });
      const windshield = new THREE.Mesh(windshieldGeometry, windshieldMaterial);
      windshield.position.set(0, 0.8, -1.6);
      group.add(windshield);

      // Wheels
      const wheelGeometry = new THREE.CylinderGeometry(0.2, 0.2, 0.15, 16);
      const wheelMaterial = new THREE.MeshPhongMaterial({ color: 0x222222, shininess: 50 });
      const wheelPositions = [
        [-0.65, 0, -0.8], [0.65, 0, -0.8],
        [-0.65, 0, 0.6], [0.65, 0, 0.6],
      ];
      wheelPositions.forEach(([x, y, z]) => {
        const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, y, z);
        group.add(wheel);
      });

      // Glow effect
      const glowGeometry = new THREE.BoxGeometry(1.4, 1, 2.7);
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: truckColors[i % truckColors.length],
        transparent: true,
        opacity: 0.05,
      });
      const glow = new THREE.Mesh(glowGeometry, glowMaterial);
      glow.position.y = 0.4;
      group.add(glow);

      // Position vehicles in a spread pattern
      const angle = (i / Math.min(vehicleCount, 8)) * Math.PI * 2;
      const radius = 4 + Math.random() * 2;
      group.position.set(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );
      group.rotation.y = -angle + Math.PI / 2;

      scene.add(group);
      vehicles.push({ group, speed: 0.003 + Math.random() * 0.005, radius, angle, baseY: 0 });
    }

    // Particle system for ambient effect
    const particleCount = 100;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 1] = Math.random() * 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: 0x3b82f6,
      size: 0.05,
      transparent: true,
      opacity: 0.6,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // Animation loop
    let animationId;
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      vehicles.forEach((v) => {
        v.angle += v.speed;
        v.group.position.x = Math.cos(v.angle) * v.radius;
        v.group.position.z = Math.sin(v.angle) * v.radius;
        v.group.position.y = v.baseY + Math.sin(v.angle * 3) * 0.05;
        v.group.rotation.y = -v.angle + Math.PI / 2;
      });

      particles.rotation.y += 0.0003;
      camera.position.x = Math.sin(Date.now() * 0.0001) * 2;

      renderer.render(scene, camera);
    };
    animate();

    sceneRef.current = { scene, camera, renderer, animationId };

    // Handle resize
    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [vehicleCount]);

  return (
    <div
      ref={mountRef}
      className={`w-full h-full ${className}`}
      style={{ minHeight: '300px' }}
    />
  );
}

export default FleetScene;
