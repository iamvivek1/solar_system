// Initialize the scene and camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Add orbit controls
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// Configuration
const CONFIG = {
    paused: false,
    simulationSpeed: 1,
    G: 0.1,  // Gravitational constant
    timeStep: 1/60
};

// Create the sun
const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
sun.mass = 1000; // Large mass to keep planets in orbit
scene.add(sun);

// Add light at the sun's position
const sunLight = new THREE.PointLight(0xffffff, 2, 100);
sun.add(sunLight);

// Array to store planets
const planets = [];

// Planet data
const planetData = [
    { name: 'Mercury', radius: 0.8, color: 0x8B8B8B, distance: 15, mass: 0.055, velocity: 0.47, rotationSpeed: 0.004 },
    { name: 'Venus', radius: 1.5, color: 0xE6C229, distance: 22, mass: 0.815, velocity: 0.35, rotationSpeed: 0.002 },
    { name: 'Earth', radius: 1.6, color: 0x3498db, distance: 30, mass: 1, velocity: 0.3, rotationSpeed: 0.003 },
    { name: 'Mars', radius: 1.3, color: 0xE27B58, distance: 38, mass: 0.107, velocity: 0.24, rotationSpeed: 0.0025 }
];

// Create planets
planetData.forEach(data => {
    const planet = new THREE.Mesh(
        new THREE.SphereGeometry(data.radius, 32, 32),
        new THREE.MeshStandardMaterial({ 
            color: data.color,
            roughness: 0.8,
            metalness: 0.2
        })
    );
    
    // Position the planet at a random angle around the sun
    const angle = Math.random() * Math.PI * 2;
    planet.position.x = Math.cos(angle) * data.distance;
    planet.position.z = Math.sin(angle) * data.distance;
    
    // Add initial velocity perpendicular to position
    planet.userData = {
        velocity: new THREE.Vector3(
            Math.sin(angle) * data.velocity,
            0,
            -Math.cos(angle) * data.velocity
        ),
        mass: data.mass,
        name: data.name,
        rotationSpeed: data.rotationSpeed
    };
    
    scene.add(planet);
    planets.push(planet);
});

// Set camera position
camera.position.set(0, 30, 60);
camera.lookAt(0, 0, 0);

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    
    if (!CONFIG.paused) {
        controls.update();
        sun.rotation.y += 0.001 * CONFIG.simulationSpeed;
        
        planets.forEach(planet => {
            const data = planet.userData;
            const direction = new THREE.Vector3().subVectors(sun.position, planet.position);
            const distanceSq = direction.lengthSq();
            const forceMagnitude = (CONFIG.G * sun.mass * data.mass) / distanceSq;
            const force = direction.normalize().multiplyScalar(forceMagnitude);
            
            // Update velocity and position
            const acceleration = force.divideScalar(data.mass);
            data.velocity.add(acceleration.multiplyScalar(CONFIG.timeStep * CONFIG.simulationSpeed));
            planet.position.add(data.velocity.clone().multiplyScalar(CONFIG.timeStep * CONFIG.simulationSpeed));
            planet.rotation.y += data.rotationSpeed * CONFIG.simulationSpeed;
        });
    }
    
    renderer.render(scene, camera);
}

// Start the animation
animate();
