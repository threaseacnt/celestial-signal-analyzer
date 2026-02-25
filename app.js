let audioCtx;
let analyser;
let source;
let dataArray;
let animationId;

const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const peakDisplay = document.getElementById('peakVal');
const sampleDisplay = document.getElementById('sampleVal');

// Set canvas resolution
function resize() {
    canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    canvas.height = canvas.offsetHeight * window.devicePixelRatio;
}
window.addEventListener('resize', resize);
resize();

async function startAudio() {
    try {
        // 1. Initialize Audio Context
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        sampleDisplay.innerText = (audioCtx.sampleRate / 1000).toFixed(1) + " kHz";

        // 2. Get Microphone Stream
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        source = audioCtx.createMediaStreamSource(stream);

        // 3. Create Analyser Node (This is where the FFT happens)
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048; // Higher = more detail

        const bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);

        // Connect nodes: Source -> Analyser
        source.connect(analyser);

        // UI Updates
        startBtn.disabled = true;
        stopBtn.disabled = false;
        startBtn.innerText = "Analyzing...";

        draw();
    } catch (err) {
        console.error("Error accessing microphone:", err);
        alert("Please allow microphone access to use the analyzer.");
    }
}

function stopAudio() {
    if (audioCtx) {
        audioCtx.close();
        cancelAnimationFrame(animationId);
        startBtn.disabled = false;
        stopBtn.disabled = true;
        startBtn.innerText = "Initialize Sensor";

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

function draw() {
    animationId = requestAnimationFrame(draw);

    // Get the frequency data
    analyser.getByteFrequencyData(dataArray);

    // Clear Canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'; // Slight trail effect
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const barWidth = (canvas.width / dataArray.length) * 2.5;
    let barHeight;
    let x = 0;

    let maxVal = 0;
    let maxIndex = 0;

    for (let i = 0; i < dataArray.length; i++) {
        barHeight = (dataArray[i] / 255) * canvas.height;

        // Peak detection logic
        if (dataArray[i] > maxVal) {
            maxVal = dataArray[i];
            maxIndex = i;
        }

        // Professional gradient look
        const hue = 180 + (i / dataArray.length) * 100; // Cyan to Blue
        ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;

        // Draw bars (from bottom up)
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
    }

    // Calculate peak frequency (simplified)
    const nyquist = audioCtx.sampleRate / 2;
    const peakFreq = Math.round(maxIndex * (nyquist / dataArray.length));
    peakDisplay.innerText = peakFreq + " Hz";
}

startBtn.addEventListener('click', startAudio);
stopBtn.addEventListener('click', stopAudio);
