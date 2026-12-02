////////////////
// PARAMETERS //
////////////////

const queryString = window.location.search;
const urlParams = new URLSearchParams(queryString);


///////////////
// CONSTANTS //
///////////////

// Werte aus einem Vergleichsvideo mit dem StreamElements-Overlay „Let it snow“ (1080p, Standardwerte) gemessen
const FALL_SPEED_PER_RADIUS = 33;   // Pixel pro Sekunde je Pixel Radius bei Tempo 1
const MIN_FALL_RADIUS = 0.5;        // Auch winzige Flocken fallen mindestens so schnell wie eine mit diesem Radius
const WIND_STRENGTH = 47;           // Maximale seitliche Bewegung aller Flocken in Pixel pro Sekunde
const WIND_FREQUENCY = 0.625;       // Wind dreht in rund 10 Sekunden einmal hin und zurück (Bogenmaß pro Sekunde)
const MAX_FRAME_TIME = 0.1;         // Längere Pausen (z. B. Quelle ausgeblendet) nicht nachholen

// Kristalle
const CRYSTAL_MAX_FALL_SPEED = 99;  // Pixel pro Sekunde der größten (nächsten) Kristalle bei Tempo 1
const CRYSTAL_MIN_DEPTH = 0.25;     // Kleinster Kristall im Verhältnis zur eingestellten Größe
const CRYSTAL_MAX_SPIN = 0.6;       // Maximale Drehung eines Kristalls in Bogenmaß pro Sekunde

// Kristallformen: Position der Seitenäste auf dem Arm und ihre Länge (jeweils Anteil der Armlänge)
const CRYSTAL_SHAPES = [
    { branches: [[0.45, 0.3], [0.7, 0.2]], hexagon: 0 },
    { branches: [[0.35, 0.22], [0.6, 0.26], [0.82, 0.14]], hexagon: 0 },
    { branches: [[0.6, 0.32]], hexagon: 0.22 }
];
const SPRITE_SIZE = 128;            // Kristalle werden einmal in dieser Größe vorgezeichnet und dann skaliert


///////////////////
// PAGE ELEMENTS //
///////////////////

const snowCanvas = document.getElementById('snow-canvas');
const snowContext = snowCanvas.getContext('2d');


/////////////
// OPTIONS //
/////////////

// Appearance
const snowflakeStyle = urlParams.get("snowflakeStyle") || "flakes";
const snowflakeSize = GetIntParam("snowflakeSize", 3);
const crystalSize = GetIntParam("crystalSize", 10);
const snowflakeColor = urlParams.get("snowflakeColor") || "#ffffff";
const snowflakeOpacity = parseFloat(urlParams.get("snowflakeOpacity") || "0.8");

// General
const snowflakeCount = GetIntParam("snowflakeCount", 75);
const snowflakeSpeed = parseFloat(urlParams.get("snowflakeSpeed") || "1");


/////////////////
// GLOBAL VARS //
/////////////////

let snowflakes = [];
let lastFrameTime = null;
let windPhase = 0;
let crystalSprites = [];
const useCrystals = snowflakeStyle === "crystals";


////////////////
// PAGE SETUP //
////////////////

if (useCrystals)
    crystalSprites = CRYSTAL_SHAPES.map(CreateCrystalSprite);

ResizeCanvas();
window.addEventListener('resize', ResizeCanvas);

requestAnimationFrame(UpdateSnow);


////////////////////
// SCHNEE OVERLAY //
////////////////////

function CreateSnowflake(anywhere) {
    if (useCrystals)
        return CreateCrystal(anywhere);

    // Radius gleichverteilt bis zur eingestellten Größe; kleinere Flocken fallen langsamer
    const radius = RandomBetween(0, snowflakeSize);

    return {
        x: RandomBetween(0, snowCanvas.width),
        y: anywhere ? RandomBetween(0, snowCanvas.height) : -radius,
        radius: radius,
        fallSpeed: FALL_SPEED_PER_RADIUS * snowflakeSpeed * Math.max(radius, MIN_FALL_RADIUS)
    };
}

function CreateCrystal(anywhere) {
    // Kleinere Kristalle wirken weiter entfernt und fallen langsamer
    const depth = RandomBetween(CRYSTAL_MIN_DEPTH, 1);
    const radius = crystalSize * depth;

    return {
        x: RandomBetween(0, snowCanvas.width),
        y: anywhere ? RandomBetween(0, snowCanvas.height) : -radius,
        radius: radius,
        fallSpeed: CRYSTAL_MAX_FALL_SPEED * snowflakeSpeed * depth,
        sprite: crystalSprites[Math.floor(Math.random() * crystalSprites.length)],
        rotation: RandomBetween(0, Math.PI * 2),
        spin: RandomBetween(-CRYSTAL_MAX_SPIN, CRYSTAL_MAX_SPIN)
    };
}

function CreateCrystalSprite(shape) {
    const sprite = document.createElement('canvas');
    sprite.width = SPRITE_SIZE;
    sprite.height = SPRITE_SIZE;

    const context = sprite.getContext('2d');
    const armLength = SPRITE_SIZE / 2 - 4;

    context.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2);
    context.strokeStyle = snowflakeColor;
    context.lineWidth = SPRITE_SIZE * 0.06;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();

    // Sechs Arme, jeder mit Seitenästen im 60-Grad-Winkel
    for (let arm = 0; arm < 6; arm++) {
        const angle = arm * Math.PI / 3;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        context.moveTo(0, 0);
        context.lineTo(cos * armLength, sin * armLength);

        for (const [position, length] of shape.branches) {
            const baseX = cos * armLength * position;
            const baseY = sin * armLength * position;

            for (const side of [-1, 1]) {
                const branchAngle = angle + side * Math.PI / 3;
                context.moveTo(baseX, baseY);
                context.lineTo(baseX + Math.cos(branchAngle) * armLength * length, baseY + Math.sin(branchAngle) * armLength * length);
            }
        }
    }

    // Optional ein kleines Sechseck in der Mitte
    if (shape.hexagon > 0) {
        for (let corner = 0; corner <= 6; corner++) {
            const angle = corner * Math.PI / 3 + Math.PI / 6;
            const x = Math.cos(angle) * armLength * shape.hexagon;
            const y = Math.sin(angle) * armLength * shape.hexagon;

            if (corner === 0)
                context.moveTo(x, y);
            else
                context.lineTo(x, y);
        }
    }

    context.stroke();
    return sprite;
}

function UpdateSnow(timestamp) {
    if (lastFrameTime === null)
        lastFrameTime = timestamp;

    const deltaTime = Math.min((timestamp - lastFrameTime) / 1000, MAX_FRAME_TIME);
    lastFrameTime = timestamp;

    // Ein gemeinsamer Wind schiebt alle Flocken gleichzeitig nach links und rechts
    windPhase += WIND_FREQUENCY * deltaTime;
    const windSpeed = Math.sin(windPhase) * WIND_STRENGTH * snowflakeSpeed;

    snowContext.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
    snowContext.globalAlpha = snowflakeOpacity;

    for (let i = 0; i < snowflakes.length; i++) {
        const flake = snowflakes[i];

        flake.x += windSpeed * deltaTime;
        flake.y += flake.fallSpeed * deltaTime;

        // Unten raus: oben an zufälliger Stelle neu starten
        if (flake.y - flake.radius > snowCanvas.height) {
            snowflakes[i] = CreateSnowflake(false);
            continue;
        }

        // Seitlich raus: auf der anderen Seite wieder herein
        if (flake.x < -flake.radius)
            flake.x = snowCanvas.width + flake.radius;
        else if (flake.x > snowCanvas.width + flake.radius)
            flake.x = -flake.radius;

        if (useCrystals)
            DrawCrystal(flake, deltaTime);
        else
            DrawSnowflake(flake);
    }

    snowContext.setTransform(1, 0, 0, 1, 0, 0);
    requestAnimationFrame(UpdateSnow);
}

function DrawSnowflake(flake) {
    snowContext.beginPath();
    snowContext.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    snowContext.fill();
}

function DrawCrystal(flake, deltaTime) {
    flake.rotation += flake.spin * deltaTime;

    const scale = flake.radius * 2 / SPRITE_SIZE;
    snowContext.setTransform(scale, 0, 0, scale, flake.x, flake.y);
    snowContext.rotate(flake.rotation);
    snowContext.drawImage(flake.sprite, -SPRITE_SIZE / 2, -SPRITE_SIZE / 2);
}


//////////////////////
// HELPER FUNCTIONS //
//////////////////////

function ResizeCanvas() {
    snowCanvas.width = window.innerWidth;
    snowCanvas.height = window.innerHeight;

    // Beim Ändern der Canvas-Größe setzt der Browser den Kontext zurück
    snowContext.fillStyle = snowflakeColor;

    // Flocken über die neue Fläche verteilen (OBS lädt Quellen teils mit Größe 0)
    snowflakes = [];
    for (let i = 0; i < snowflakeCount; i++)
        snowflakes.push(CreateSnowflake(true));
}

function RandomBetween(min, max) {
    return Math.random() * (max - min) + min;
}
