// Main Solar System Simulation Configuration
const CONFIG = {
    G: 0.01,
    timeStep: 0.01,
    simulationSpeed: 1,
    showOrbits: true,
    showLabels: true,
    showVectors: false,
    paused: false,
    cameraDistance: 50,
    cameraHeight: 20,
    starCount: 2000,
    starSize: 0.1,
    starColor: 0xffffff
};

// Scene setup
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 5000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

// Add OrbitControls
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.screenSpacePanning = false;
controls.minDistance = 10;
controls.maxDistance = 500;
controls.maxPolarAngle = Math.PI / 1.5;

// Lighting
const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
scene.add(ambientLight);

const sunLight = new THREE.PointLight(0xffffff, 1, 0, 0.1);
sunLight.position.set(0, 0, 0);
scene.add(sunLight);

// Create starfield
function createStarfield() {
    const starsGeometry = new THREE.BufferGeometry();
    const starVertices = [];
    
    for (let i = 0; i < CONFIG.starCount; i++) {
        const x = (Math.random() - 0.5) * 2000;
        const y = (Math.random() - 0.5) * 2000;
        const z = (Math.random() - 0.5) * 2000;
        starVertices.push(x, y, z);
    }
    
    starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
    
    const starsMaterial = new THREE.PointsMaterial({
        color: CONFIG.starColor,
        size: CONFIG.starSize,
        transparent: true
    });
    
    const starField = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(starField);
}

// Create the Sun with texture
function createSun() {
    const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
    const sunMaterial = new THREE.MeshPhongMaterial({
        color: 0xffff00,
        emissive: 0xffff00,
        emissiveIntensity: 0.5,
        shininess: 100
    });
    
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.mass = 1000;
    
    // Add sun glow effect
    const glowGeometry = new THREE.SphereGeometry(6, 32, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0xffff00,
        transparent: true,
        opacity: 0.3
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    sun.add(glow);
    
    scene.add(sun);
    return sun;
}

// Planet data
const PLANET_DATA = {
    Mercury: {
        radius: 0.38,
        color: 0x8c8c8c,
        distance: 7,
        mass: 0.1,
        velocity: 1.5,
        rotationSpeed: 0.01,
        orbitSpeed: 4.1,
        texture: 'https://threejs.org/examples/textures/planets/mercury_1024.jpg',
        description: 'The smallest planet in our solar system and closest to the Sun.'
    },
    Venus: {
        radius: 0.95,
        color: 0xe6e6e6,
        distance: 10.8,
        mass: 0.8,
        velocity: 1.2,
        rotationSpeed: 0.005,
        orbitSpeed: 1.6,
        texture: 'https://threejs.org/examples/textures/planets/venus_surface_1024.jpg',
        description: 'Similar in size to Earth, but with a toxic atmosphere of carbon dioxide.'
    },
    Earth: {
        radius: 1,
        color: 0x1a66ff,
        distance: 15,
        mass: 1,
        velocity: 1,
        rotationSpeed: 0.02,
        orbitSpeed: 1,
        texture: 'https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg',
        description: 'Our home planet, the only known place in the universe confirmed to host life.'
    },
    Mars: {
        radius: 0.53,
        color: 0xff4500,
        distance: 22.8,
        mass: 0.2,
        velocity: 0.8,
        rotationSpeed: 0.015,
        orbitSpeed: 0.5,
        texture: 'https://threejs.org/examples/textures/planets/mars_1024.jpg',
        description: 'The Red Planet, with the largest volcano and canyon in the solar system.'
    }
};

// Create sun and initialize planets array
const sun = createSun();
const planets = [];
const trailLength = 1000;

// UI Elements
const planetDetailsDiv = document.getElementById('planet-details');
const planetNameEl = document.getElementById('planet-name');
const planetImageEl = document.getElementById('planet-image');
const planetInfoEl = document.getElementById('planet-info');

// Raycaster for click detection
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Initialize the scene
async function init() {
    // Create starfield
    createStarfield();
    
    // Create planets
    for (const [name, data] of Object.entries(PLANET_DATA)) {
        const planet = await createPlanet(name, data);
        planets.push(planet);
    }
    
    // Set camera position
    camera.position.z = CONFIG.cameraDistance;
    camera.position.y = CONFIG.cameraHeight;
    camera.lookAt(0, 0, 0);
    
    // Setup event listeners
    setupEventListeners();
    
    // Start animation
    animate();
    
    // Show tutorial on first visit
    if (!localStorage.getItem('tutorialShown')) {
        document.getElementById('tutorial').style.display = 'flex';
        localStorage.setItem('tutorialShown', 'true');
    }
}

// Helper function to update speed display
function updateSpeedDisplay() {
    document.getElementById('speed-display').textContent = `${CONFIG.simulationSpeed.toFixed(1)}x`;
}

// Search for a planet
function searchPlanet() {
    const searchTerm = document.getElementById('search-planet').value.trim().toLowerCase();
    if (!searchTerm) return;
    
    const foundPlanet = planets.find(p => p.name.toLowerCase().includes(searchTerm));
    if (foundPlanet) {
        displayPlanetDetails(foundPlanet);
        // Focus camera on planet
        controls.target.copy(foundPlanet.position);
    }
}

// Initialize the application
init();

// Set up all event listeners
function setupEventListeners() {
    // Window resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
    
    // Planet click
    window.addEventListener('click', (event) => {
        // Only proceed if not clicking on UI elements
        if (event.target.closest('#ui-container')) return;
        
        // Update mouse position
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        
        // Check for planet intersection
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(planets.map(p => p.planet));
        
        if (intersects.length > 0) {
            const clickedPlanet = planets.find(p => p.planet === intersects[0].object);
            if (clickedPlanet) {
                displayPlanetDetails(clickedPlanet);
                // Focus camera on planet
                controls.target.copy(clickedPlanet.position);
            }
        }
    });
    
    // UI Controls
    document.getElementById('play-pause').addEventListener('click', () => {
        CONFIG.paused = !CONFIG.paused;
        const icon = document.querySelector('#play-pause i');
        icon.textContent = CONFIG.paused ? 'play_arrow' : 'pause';
    });
    
    document.getElementById('speed-up').addEventListener('click', () => {
        CONFIG.simulationSpeed = Math.min(10, CONFIG.simulationSpeed * 1.5);
        updateSpeedDisplay();
    });
    
    document.getElementById('speed-down').addEventListener('click', () => {
        CONFIG.simulationSpeed = Math.max(0.1, CONFIG.simulationSpeed / 1.5);
        updateSpeedDisplay();
    });
    
    document.getElementById('toggle-paths').addEventListener('click', () => {
        CONFIG.showOrbits = !CONFIG.showOrbits;
    });
    
    document.getElementById('toggle-labels').addEventListener('click', () => {
        CONFIG.showLabels = !CONFIG.showLabels;
    });
    
    document.getElementById('toggle-vectors').addEventListener('click', () => {
        CONFIG.showVectors = !CONFIG.showVectors;
    });
    
    document.getElementById('search-btn').addEventListener('click', searchPlanet);
    document.getElementById('search-planet').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchPlanet();
    });
    
    document.querySelector('.close-btn').addEventListener('click', () => {
        planetDetailsDiv.style.display = 'none';
    });
    
    document.getElementById('help-btn').addEventListener('click', () => {
        document.getElementById('tutorial').style.display = 'flex';
    });
    
    document.getElementById('close-tutorial').addEventListener('click', () => {
        document.getElementById('tutorial').style.display = 'none';
    });
    
    // Keyboard controls
    const keys = {};
    window.addEventListener('keydown', (e) => {
        keys[e.key.toLowerCase()] = true;
        
        // Space to pause/play
        if (e.code === 'Space') {
            e.preventDefault();
            document.querySelector('#play-pause').click();
        }
    });
    
    window.addEventListener('keyup', (e) => {
        keys[e.key.toLowerCase()] = false;
    });
    
    // WASD camera controls
    function handleCameraMovement() {
        const moveSpeed = 0.5;
        if (keys['w']) camera.position.add(controls.target.clone().sub(camera.position).normalize().multiplyScalar(moveSpeed));
        if (keys['s']) camera.position.sub(controls.target.clone().sub(camera.position).normalize().multiplyScalar(moveSpeed));
        if (keys['a']) camera.position.add(new THREE.Vector3().crossVectors(controls.target.clone().sub(camera.position), camera.up).normalize().multiplyScalar(moveSpeed));
        if (keys['d']) camera.position.sub(new THREE.Vector3().crossVectors(controls.target.clone().sub(camera.position), camera.up).normalize().multiplyScalar(moveSpeed));
    }
    
    // Add camera movement to animation loop
    function animateWithCamera() {
        requestAnimationFrame(animateWithCamera);
        if (!CONFIG.paused) {
            handleCameraMovement();
        }
    }
    
    animateWithCamera();
}

// Create a planet with textures and details
async function createPlanet(name, data) {
    const { radius, color, distance, mass, velocity, rotationSpeed, texture } = data;
    
    // Create planet geometry and material
    const geometry = new THREE.SphereGeometry(radius, 32, 32);
    let material;
    
    try {
        const textureLoader = new THREE.TextureLoader();
        const planetTexture = await new Promise((resolve) => {
            textureLoader.load(texture, resolve);
        });
        
        material = new THREE.MeshPhongMaterial({
            map: planetTexture,
            bumpScale: 0.05,
            specular: new THREE.Color('grey'),
            shininess: 5
        });
    } catch (error) {
        console.warn(`Failed to load texture for ${name}, using fallback color.`);
        material = new THREE.MeshPhongMaterial({
            color: color,
            shininess: 10
        });
    }
    
    const planet = new THREE.Mesh(geometry, material);
    planet.position.x = distance;
    
    // Create orbit ring
    const orbitGeometry = new THREE.BufferGeometry();
    const orbitMaterial = new THREE.LineBasicMaterial({ 
        color: 0xffffff, 
        transparent: true, 
        opacity: 0.3 
    });
    
    const orbitPoints = [];
    const segments = 128;
    for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        orbitPoints.push(new THREE.Vector3(
            Math.cos(theta) * distance,
            0,
            Math.sin(theta) * distance
        ));
    }
    
    orbitGeometry.setFromPoints(orbitPoints);
    const orbit = new THREE.Line(orbitGeometry, orbitMaterial);
    orbit.rotation.x = Math.PI / 2; // Make it horizontal
    
    // Create trail
    const trailGeometry = new THREE.BufferGeometry();
    const trailMaterial = new THREE.LineBasicMaterial({ 
        color: 0x4a90e2, 
        transparent: true, 
        opacity: 0.7 
    });
    
    const trailPositions = new Float32Array(trailLength * 3);
    trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trail = new THREE.Line(trailGeometry, trailMaterial);
    
    // Create label
    const label = document.createElement('div');
    label.className = 'planet-label';
    label.textContent = name;
    document.body.appendChild(label);
    
    // Add to scene
    scene.add(planet);
    scene.add(orbit);
    scene.add(trail);
    
    // Store planet data
    const planetObj = {
        name,
        planet,
        orbit,
        trail,
        label,
        mass,
        velocity: new THREE.Vector3(0, velocity, 0),
        position: new THREE.Vector3(distance, 0, 0),
        initialPosition: new THREE.Vector3(distance, 0, 0),
        trailIndex: 0,
        rotationSpeed: rotationSpeed,
        data
    };
    
    return planetObj;
}

// Display planet details
function displayPlanetDetails(planet) {
    const { name, data } = planet;
    const distanceToSun = planet.position.distanceTo(sun.position).toFixed(3);
    const speed = planet.velocity.length().toFixed(3);
    const gravitationalForce = ((CONFIG.G * sun.mass * planet.mass) / (distanceToSun * distanceToSun)).toFixed(3);
    
    planetNameEl.textContent = name;
    planetImageEl.style.backgroundImage = `url(${data.texture})`;
    
    planetInfoEl.innerHTML = `
        <p>${data.description}</p>
        <div class="info-row">
            <span class="info-label">Distance to Sun:</span>
            <span class="info-value">${distanceToSun} AU</span>
        </div>
        <div class="info-row">
            <span class="info-label">Orbital Speed:</span>
            <span class="info-value">${speed} AU/s</span>
        </div>
        <div class="info-row">
            <span class="info-label">Gravitational Force:</span>
            <span class="info-value">${gravitationalForce} N</span>
        </div>
        <div class="info-row">
            <span class="info-label">Mass:</span>
            <span class="info-value">${planet.mass} M⊕</span>
        </div>
        <div class="info-row">
            <span class="info-label">Radius:</span>
            <span class="info-value">${data.radius} R⊕</span>
        </div>
    `;
    
    planetDetailsDiv.style.display = 'block';
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    
    if (!CONFIG.paused) {
        // Update controls
        controls.update();
        
        // Rotate the sun
        sun.rotation.y += 0.001 * CONFIG.simulationSpeed;
        
        // Update planets
        planets.forEach(p => {
            // Calculate gravitational force from the sun
            const distance = p.position.distanceTo(sun.position);
            const forceDirection = new THREE.Vector3().subVectors(sun.position, p.position).normalize();
            const forceMagnitude = (CONFIG.G * sun.mass * p.mass) / (distance * distance);
            const force = forceDirection.multiplyScalar(forceMagnitude);
            
            // Update velocity and position
            const acceleration = new THREE.Vector3().copy(force).divideScalar(p.mass);
            p.velocity.add(acceleration.multiplyScalar(CONFIG.timeStep * CONFIG.simulationSpeed));
            p.position.add(p.velocity.clone().multiplyScalar(CONFIG.timeStep * CONFIG.simulationSpeed));
            
            // Update planet position and rotation
            p.planet.position.copy(p.position);
            p.planet.rotation.y += p.rotationSpeed * CONFIG.simulationSpeed;
            
            // Update trail
            const positions = p.trail.geometry.attributes.position.array;
            positions[p.trailIndex * 3] = p.position.x;
            positions[p.trailIndex * 3 + 1] = p.position.y;
            positions[p.trailIndex * 3 + 2] = p.position.z;
            p.trailIndex = (p.trailIndex + 1) % trailLength;
            p.trail.geometry.setDrawRange(0, p.trailIndex);
            p.trail.geometry.attributes.position.needsUpdate = true;
            
            // Update label position
            if (p.label) {
                const labelPos = p.position.clone().project(camera);
                p.label.style.transform = `translate(calc(${(labelPos.x * 0.5 + 0.5) * 100}% - 50%), calc(${(-labelPos.y * 0.5 + 0.5) * 100}% - 50%)`;
                p.label.style.opacity = CONFIG.showLabels ? '0.8' : '0';
            }
        });
        
        // Toggle orbit visibility
        planets.forEach(p => {
            if (p.orbit) p.orbit.visible = CONFIG.showOrbits;
            if (p.trail) p.trail.visible = CONFIG.showOrbits;
        });
    }
    
    renderer.render(scene, camera);
}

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
    showOrbits: true,
    showLabels: true,
    showVectors: false,
    G: 0.1,  // Gravitational constant
    timeStep: 1/60
};

// Create the sun with a yellow color and larger size
const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
sun.mass = 1000; // Large mass to keep planets in orbit
scene.add(sun);

// Add point light at the sun's position
const sunLight = new THREE.PointLight(0xffffff, 2, 100);
sun.add(sunLight);

// Array to store planets
const planets = [];

// Planet data
const planetData = [
    {
        name: 'Mercury',
        radius: 0.8,
        color: 0x8B8B8B,
        distance: 15,
        mass: 0.055,
        velocity: 0.47,
        rotationSpeed: 0.004
    },
    {
        name: 'Venus',
        radius: 1.5,
        color: 0xE6C229,
        distance: 22,
        mass: 0.815,
        velocity: 0.35,
        rotationSpeed: 0.002
    },
    {
        name: 'Earth',
        radius: 1.6,
        color: 0x3498db,
        distance: 30,
        mass: 1,
        velocity: 0.3,
        rotationSpeed: 0.003
    },
    {
        name: 'Mars',
        radius: 1.3,
        color: 0xE27B58,
        distance: 38,
        mass: 0.107,
        velocity: 0.24,
        rotationSpeed: 0.0025
    }
];

// Create planets
planetData.forEach(data => {
    const planetGeometry = new THREE.SphereGeometry(data.radius, 32, 32);
    const planetMaterial = new THREE.MeshStandardMaterial({ 
        color: data.color,
        roughness: 0.8,
        metalness: 0.2
    });
    
    const planet = new THREE.Mesh(planetGeometry, planetMaterial);
    
    // Position the planet at a random angle around the sun
    const angle = Math.random() * Math.PI * 2;
    planet.position.x = Math.cos(angle) * data.distance;
    planet.position.z = Math.sin(angle) * data.distance;
    
    // Add initial velocity perpendicular to position
    const velocity = new THREE.Vector3(
        Math.sin(angle) * data.velocity,
        0,
        -Math.cos(angle) * data.velocity
    );
    
    planet.userData = {
        velocity: velocity,
        mass: data.mass,
        name: data.name,
        rotationSpeed: data.rotationSpeed,
        color: data.color
    };
    
    // Add to scene and planets array
    scene.add(planet);
    planets.push(planet);
});

// Set camera position and controls
camera.position.set(0, 30, 60);
camera.lookAt(0, 0, 0);

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop with physics
function animate() {
    requestAnimationFrame(animate);
    
    if (!CONFIG.paused) {
        // Update controls
        controls.update();
        
        // Rotate the sun
        sun.rotation.y += 0.001 * CONFIG.simulationSpeed;
        
        // Update each planet
        planets.forEach(planet => {
            const data = planet.userData;
            
            // Calculate gravitational force
            const direction = new THREE.Vector3().subVectors(sun.position, planet.position);
            const distanceSq = direction.lengthSq();
            const forceMagnitude = (CONFIG.G * sun.mass * data.mass) / distanceSq;
            const force = direction.normalize().multiplyScalar(forceMagnitude);
            
            // Update velocity (F = ma, so a = F/m)
            const acceleration = force.divideScalar(data.mass);
            data.velocity.add(acceleration.multiplyScalar(CONFIG.timeStep * CONFIG.simulationSpeed));
            
            // Update position
            planet.position.add(data.velocity.clone().multiplyScalar(CONFIG.timeStep * CONFIG.simulationSpeed));
            
            // Rotate the planet
            planet.rotation.y += data.rotationSpeed * CONFIG.simulationSpeed;
        });
    }
    
    renderer.render(scene, camera);
}

// Start the animation
animate();

// Function to display planet details
function displayPlanetDetails(planet) {
    const data = planet.userData;
    const distanceToSun = planet.position.distanceTo(sun.position).toFixed(2);
    const speed = data.velocity.length().toFixed(2);
    const gravitationalForce = ((CONFIG.G * sun.mass * data.mass) / (distanceToSun * distanceToSun)).toFixed(2);
    
    document.getElementById('planet-name').textContent = data.name;
    document.getElementById('planet-info').innerHTML = `
        <p>Distance to Sun: ${distanceToSun} AU</p>
        <p>Orbital Speed: ${speed} AU/s</p>
        <p>Mass: ${data.mass} M⊕</p>
        <p>Gravitational Force: ${gravitationalForce} N</p>
    `;
    document.getElementById('planet-details').style.display = 'block';
}

// Click handler for planets
renderer.domElement.addEventListener('click', (event) => {
    // Update the mouse position
    const mouse = new THREE.Vector2();
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;
    
    // Create raycaster
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    
    // Check for intersections with planets
    const intersects = raycaster.intersectObjects(planets);
    
    if (intersects.length > 0) {
        const planet = intersects[0].object;
        displayPlanetDetails(planet);
    }
});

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
    showOrbits: true,
    showLabels: true,
    showVectors: false,
    G: 0.1,  // Gravitational constant
    timeStep: 1/60
};

// Create the sun with a yellow color and larger size
const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
sun.mass = 1000; // Large mass to keep planets in orbit
scene.add(sun);

// Add point light at the sun's position
const sunLight = new THREE.PointLight(0xffffff, 2, 100);
sun.add(sunLight);

// Array to store planets
const planets = [];

// Planet data
const planetData = [
    {
        name: 'Mercury',
        radius: 0.8,
        color: 0x8B8B8B,
        distance: 15,
        mass: 0.055,
        velocity: 0.47,
        rotationSpeed: 0.004
    },
    {
        name: 'Venus',
        radius: 1.5,
        color: 0xE6C229,
        distance: 22,
        mass: 0.815,
        velocity: 0.35,
        rotationSpeed: 0.002
    },
    {
        name: 'Earth',
        radius: 1.6,
        color: 0x3498db,
        distance: 30,
        mass: 1,
        velocity: 0.3,
        rotationSpeed: 0.003
    },
    {
        name: 'Mars',
        radius: 1.3,
        color: 0xE27B58,
        distance: 38,
        mass: 0.107,
        velocity: 0.24,
        rotationSpeed: 0.0025
    }
];

// Create planets
planetData.forEach(data => {
    const planetGeometry = new THREE.SphereGeometry(data.radius, 32, 32);
    const planetMaterial = new THREE.MeshStandardMaterial({ 
        color: data.color,
        roughness: 0.8,
        metalness: 0.2
    });
    
    const planet = new THREE.Mesh(planetGeometry, planetMaterial);
    
    // Position the planet at a random angle around the sun
    const angle = Math.random() * Math.PI * 2;
    planet.position.x = Math.cos(angle) * data.distance;
    planet.position.z = Math.sin(angle) * data.distance;
    
    // Add initial velocity perpendicular to position
    const velocity = new THREE.Vector3(
        Math.sin(angle) * data.velocity,
        0,
        -Math.cos(angle) * data.velocity
    );
    
    planet.userData = {
        velocity: velocity,
        mass: data.mass,
        name: data.name,
        rotationSpeed: data.rotationSpeed,
        color: data.color
    };
    
    // Add to scene and planets array
    scene.add(planet);
    planets.push(planet);
});

// Set camera position and controls
camera.position.set(0, 30, 60);
camera.lookAt(0, 0, 0);

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop with physics
function animate() {
    requestAnimationFrame(animate);
    
    if (!CONFIG.paused) {
        // Update controls
        controls.update();
        
        // Rotate the sun
        sun.rotation.y += 0.001 * CONFIG.simulationSpeed;
        
        // Update each planet
        planets.forEach(planet => {
            const data = planet.userData;
            
            // Calculate gravitational force
            const direction = new THREE.Vector3().subVectors(sun.position, planet.position);
            const distanceSq = direction.lengthSq();
            const forceMagnitude = (CONFIG.G * sun.mass * data.mass) / distanceSq;
            const force = direction.normalize().multiplyScalar(forceMagnitude);
            
            // Update velocity (F = ma, so a = F/m)
            const acceleration = force.divideScalar(data.mass);
            data.velocity.add(acceleration.multiplyScalar(CONFIG.timeStep * CONFIG.simulationSpeed));
            
            // Update position
            planet.position.add(data.velocity.clone().multiplyScalar(CONFIG.timeStep * CONFIG.simulationSpeed));
            
            // Rotate the planet
            planet.rotation.y += data.rotationSpeed * CONFIG.simulationSpeed;
        });
    }
    
    renderer.render(scene, camera);
}

// Start the animation
animate();

// Function to display planet details
function displayPlanetDetails(planet) {
    const data = planet.userData;
    const distanceToSun = planet.position.distanceTo(sun.position).toFixed(2);
    const speed = data.velocity.length().toFixed(2);
    const gravitationalForce = ((CONFIG.G * sun.mass * data.mass) / (distanceToSun * distanceToSun)).toFixed(2);
    
    document.getElementById('planet-name').textContent = data.name;
    document.getElementById('planet-info').innerHTML = `
        <p>Distance to Sun: ${distanceToSun} AU</p>
        <p>Orbital Speed: ${speed} AU/s</p>
        <p>Mass: ${data.mass} M⊕</p>
        <p>Gravitational Force: ${gravitationalForce} N</p>
    `;
    document.getElementById('planet-details').style.display = 'block';
}

// Click handler for planets
renderer.domElement.addEventListener('click', (event) => {
    // Update the mouse position
    const mouse = new THREE.Vector2();
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;
    
    // Create raycaster
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    
    // Check for intersections with planets
    const intersects = raycaster.intersectObjects(planets);
    
    if (intersects.length > 0) {
        const planet = intersects[0].object;
        displayPlanetDetails(planet);
    }
});

// Animation loop
function animate() {
    requestAnimationFrame(animate);

    // Rotate the sun
    sun.rotation.y += 0.001;

    // Animate planets
    planets.forEach(p => {
        const distance = p.position.distanceTo(sun.position);
        const forceDirection = new THREE.Vector3().subVectors(sun.position, p.position).normalize();
        const forceMagnitude = (G * sun.mass * p.mass) / (distance * distance);
        const force = forceDirection.multiplyScalar(forceMagnitude);

        const acceleration = new THREE.Vector3().copy(force).divideScalar(p.mass);
        p.velocity.add(acceleration.multiplyScalar(timeStep));
        p.position.add(p.velocity.multiplyScalar(timeStep));

        p.planet.position.copy(p.position);
        p.planet.rotation.y += p.rotationSpeed; // Use individual rotation speed

        // Update trail
        const positions = p.trail.geometry.attributes.position.array;
        positions[p.trailIndex * 3] = p.position.x;
        positions[p.trailIndex * 3 + 1] = p.position.y;
        positions[p.trailIndex * 3 + 2] = p.position.z;
        p.trailIndex = (p.trailIndex + 1) % trailLength;
        p.trail.geometry.setDrawRange(0, p.trailIndex);
        p.trail.geometry.attributes.position.needsUpdate = true;
    });

    renderer.render(scene, camera);
}

animate();

// Handle window resizing
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Handle click event
window.addEventListener('mousedown', (event) => {
    // Calculate mouse position in normalized device coordinates (-1 to +1)
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    // Update the raycaster with the camera and mouse position
    raycaster.setFromCamera(mouse, camera);

    // Calculate objects intersecting the ray
    const intersects = raycaster.intersectObjects(planets.map(p => p.planet));

    if (intersects.length > 0) {
        // Get the first intersected object (the closest one)
        const intersectedObject = intersects[0].object;
        // Find the corresponding planet in our planets array
        const clickedPlanet = planets.find(p => p.planet === intersectedObject);
        if (clickedPlanet) {
            displayPlanetDetails(clickedPlanet);
        }
    }
});
