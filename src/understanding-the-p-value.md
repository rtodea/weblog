---
title: Understanding the p-Value
---

```js
// Helper functions for binomial calculations
function combinations(n, k) {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  if (k > n / 2) k = n - k;
  let res = 1;
  for (let i = 1; i <= k; i++) res = res * (n - i + 1) / i;
  return res;
}

function binomialPMF(k, n, p) {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  if (n <= 500) return combinations(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
  // Large n: combinations() overflows and 0.5^n underflows, so work with logarithms.
  let logC = 0;
  const m = Math.min(k, n - k);
  for (let i = 1; i <= m; i++) logC += Math.log(n - i + 1) - Math.log(i);
  return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

// Smallest number of Heads whose two-tailed p-value is at most alpha.
// Returns n + 1 when even "all Heads" is not extreme enough.
function findCriticalValue(n, p, alpha) {
  const upperTailAlpha = alpha / 2;
  let probSum = 0;
  for (let k = n; k >= 0; k--) {
    probSum += binomialPMF(k, n, p);
    if (probSum > upperTailAlpha) {
      return k + 1;
    }
  }
  return n + 1; // Fallback
}

// Two-tailed p-value for k Heads in n tosses of a fair coin.
function calculatePValue(n, k) {
  if (k < 0 || k > n) return 0;

  // For p=0.5, the distribution is symmetric around n/2
  const expected = n / 2;
  const distance = Math.abs(k - expected);

  // High side extreme: k >= expected + distance
  // Low side extreme: k <= expected - distance
  const kHigh = Math.ceil(expected + distance);

  let probHigh = 0;
  for (let i = kHigh; i <= n; i++) {
    probHigh += binomialPMF(i, n, 0.5);
  }

  // Two-tailed p-value is 2 * probHigh (due to symmetry)
  // Cap at 1.0 (e.g. if k is exactly n/2, probHigh is > 0.5)
  return Math.min(1, 2 * probHigh);
}

// "0.34" for ordinary values, "0.00008" for tiny ones.
function formatP(p) {
  if (p >= 0.1) return p.toFixed(2);
  if (p >= 0.001) return p.toFixed(3);
  if (p >= 1e-6) return p.toPrecision(1);
  return "less than 0.000001";
}

// Shared colours for the charts: ordinary outcomes vs. outcomes "at least as extreme".
const colorOrdinary = "steelblue";
const colorExtreme = "#e8743b";

// 3D coins: mid-tone faces with a darker rim and a high-contrast letter,
// so they read on both the light and the dark page background.
const coinColors = {
  heads: {face: "#f0b400", rim: "#a87400", text: "#3b2a00"},
  tails: {face: "#6b7280", rim: "#3f4651", text: "#ffffff"},
  edge: "#4a4f5a"
};
```

# Understanding the ${tex`p`}-Value

```js
const n_summary_input = Inputs.number([1, 1000], {value: 10, label: "Tosses"});
const n_summary = Generators.input(n_summary_input);
```

## Summary --- Rule of Thumb (TLDR)

The **${tex`p`}-value** answers one question:

> If nothing special is going on, how often would pure luck give a result at least as surprising as the one I just saw?

A small ${tex`p`}-value means "luck alone rarely does this". A large one means "luck does this all the time".

More formally: the ${tex`p`}-value is the probability of seeing a result as extreme as (or more extreme than) what you observed, assuming the **Null Hypothesis** (the "it's just luck" assumption) is true.

### The Formula in Four Parts

For a coin tossed ${tex`n`} times that showed ${tex`k`} Heads, that probability has four parts:

<style>
.pv-formula {
  --pv-both: #e8a50c;
  --pv-sum: #4269d0;
  --pv-ways: #3ca951;
  --pv-seq: #a463f2;
  margin: 1rem 0 1.5rem;
  max-width: 640px;
}
.pv-formula .pv-math {
  overflow-x: auto;
  overflow-y: hidden;
  padding: 0.5rem 0;
}
.pv-formula .pv-math .katex-display { margin: 0; }
.pv-formula .pv-math .katex-display > .katex { text-align: left; }
.pv-formula .pv-both { --pv-c: var(--pv-both); }
.pv-formula .pv-sum { --pv-c: var(--pv-sum); }
.pv-formula .pv-ways { --pv-c: var(--pv-ways); }
.pv-formula .pv-seq { --pv-c: var(--pv-seq); }
.pv-formula .katex .pv-both,
.pv-formula .katex .pv-sum,
.pv-formula .katex .pv-ways,
.pv-formula .katex .pv-seq {
  display: inline-block;
  padding: 0.18em 0.32em;
  border-radius: 0.3em;
  background: color-mix(in srgb, var(--pv-c) 26%, var(--theme-background));
  box-shadow: inset 0 -0.14em 0 var(--pv-c);
}
.pv-formula .pv-example-label {
  margin: 0.75rem 0 0;
  font-size: 0.85em;
  color: var(--theme-foreground-muted);
}
.pv-formula dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.6rem 0.9rem;
  align-items: center;
  margin: 0.75rem 0 0;
  font-size: 0.92em;
  line-height: 1.35;
}
.pv-formula dt { justify-self: center; }
.pv-formula dd { margin: 0; }
.pv-formula .pv-note {
  margin: 0.75rem 0 0;
  font-size: 0.85em;
  color: var(--theme-foreground-muted);
}
@media (max-width: 480px) {
  .pv-formula .pv-math { font-size: 0.85em; }
  .pv-formula .pv-math .pv-ways,
  .pv-formula .pv-math .pv-sum { padding-left: 0.16em; padding-right: 0.16em; }
}
</style>

```js
const texPart = tex.options({trust: true, strict: false});
const texPartBlock = tex.options({trust: true, strict: false, displayMode: true});
display(html`<div class="pv-formula">
  <div class="pv-math">${texPartBlock`p\text{-value} = \htmlClass{pv-both}{2} \times \htmlClass{pv-sum}{\sum_{i=k}^{n}} \, \htmlClass{pv-ways}{\binom{n}{i}} \times \htmlClass{pv-seq}{0.5^{\,n}}`}</div>
  <dl>
    <dt>${texPart`\htmlClass{pv-both}{2}`}</dt>
    <dd><b>Both ends count.</b> Too many Tails is as suspicious as too many Heads, so we count one end and double it.</dd>
    <dt>${texPart`\htmlClass{pv-sum}{\textstyle\sum_{i=k}^{n}}`}</dt>
    <dd><b>Add up</b> your result and everything more extreme: ${tex`k`} Heads, ${tex`k+1`} Heads, and so on up to ${tex`n`} Heads.</dd>
    <dt>${texPart`\htmlClass{pv-ways}{\tbinom{n}{i}}`}</dt>
    <dd><b>The number of ways</b> to get exactly ${tex`i`} Heads in ${tex`n`} tosses.</dd>
    <dt>${texPart`\htmlClass{pv-seq}{0.5^{\,n}}`}</dt>
    <dd><b>The chance of each one of those ways</b>: every toss of a fair coin has a chance of ${tex`0.5`}, and there are ${tex`n`} tosses.</dd>
  </dl>
  <p class="pv-example-label">With ${tex`7`} Heads in ${tex`10`} tosses the ${tex`p`}-value is ${tex`0.34`}:</p>
  <div class="pv-math">${texPartBlock`\htmlClass{pv-both}{2} \times \htmlClass{pv-sum}{\big( \htmlClass{pv-ways}{120} + \htmlClass{pv-ways}{45} + \htmlClass{pv-ways}{10} + \htmlClass{pv-ways}{1} \big)} \times \htmlClass{pv-seq}{0.5^{10}}`}</div>
  <p class="pv-note">The formula is written for more Heads than Tails. With more Tails, count the Tails instead. <a href="#the-math-behind-the-calculators">The math section</a> builds it step by step.</p>
</div>`);
```

### Significant or Not

*   **${tex`p \le 0.05`}**: **Statistically Significant**. Luck alone would produce a result like this at most 1 time in 20.
*   **${tex`p > 0.05`}**: **Not Significant**. The result could easily be random noise.

### Quick Tipping Point

How far from 50/50 do the tosses of a coin have to be before "it's a fair coin" stops being a good explanation?

```js
display(n_summary_input);
```

```js
const criticalSummary = findCriticalValue(n_summary, 0.5, 0.05);
display(criticalSummary > n_summary
  ? html`<p>With <b>${n_summary}</b> tosses you can never tell: even <b>${n_summary}</b> Heads out of ${n_summary} happens to a fair coin too often (${tex`p`} = ${formatP(calculatePValue(n_summary, n_summary))}). You need more tosses.</p>`
  : html`<p>With <b>${n_summary}</b> tosses, you need at least <b>${criticalSummary}</b> Heads (or at least ${criticalSummary} Tails). A fair coin gives a result that far from 50/50 at most 5% of the time.</p>`);
```

[Try the advanced calculator below](#tipping-point-calculator).

## Why Do We Care?

In science, medicine, and critical thinking, we often need to decide if an observation is "real" or just a random fluke. For example:
*   Does a new drug *actually* cure a disease, or did patients get better on their own?
*   Is a coin *actually* rigged, or did we just get lucky with 10 Heads in a row?
*   Is a global temperature rise *actually* significant, or is it normal fluctuation?

The **${tex`p`}-value** is the standard tool we use to quantify this uncertainty.
It helps us draw the line between "random noise" and "statistically significant discovery."

Let's explore the concept from first principles using the following experiment: **tossing a coin**.
Once the coin makes sense, we will [swap it for a drug trial](#from-coins-to-medicine). It turns out to be the same experiment.

## The Experiment

Imagine we have a coin with two sides: **Heads** and **Tails**. 
If it is fair, each side has an equal probability of appearing 

> ${tex`\Pr(\text{Heads}) = \Pr(\text{Tails}) = \frac{\text{Number of favorable outcomes}}{\text{Number of possible outcomes}} = \frac{1}{2} = 0.5`}

### "Dropping Coins" Simulation

We replace tossing a coin ${tex`n`} times with a computer simulation of dropping ${tex`n`} coins.

```js
const rollsInput = Inputs.range([10, 1000], {value: 100, step: 10, label: "Number of Tosses (n)"});
const rolls = Generators.input(rollsInput);
view(rollsInput);
```

```js
// Simulate the tosses (0 = Tails, 1 = Heads)
const data = Array.from({length: rolls}, () => Math.random() < 0.5 ? "Heads" : "Tails");

// Count occurrences
const counts = d3.rollup(data, v => v.length, d => d);
const flatCounts = Array.from(counts, ([face, count]) => ({face, count}));
```

A small simulation of tossing ${tex`n`} coins.

```js
const THREE = await import("https://esm.sh/three@0.160.0");

const container = html`<div style="width: 100%; height: 300px; background: var(--theme-background); border-radius: 8px; overflow: hidden; position: relative;"></div>`;
display(container);

const width = container.clientWidth || 640;
const height = 300;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(width, height);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// Intensities are in three.js physical units: together they light a flat coin at about full colour.
const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
scene.add(ambientLight);
const directionalLight = new THREE.DirectionalLight(0xffffff, 2.4);
directionalLight.position.set(5, 10, 7.5);
scene.add(directionalLight);

// Adaptive camera position based on number of tosses
const colsAdjust = Math.ceil(Math.sqrt(rolls));
const adaptiveZ = Math.max(15, colsAdjust * 2.5);
camera.position.z = adaptiveZ;
camera.position.y = adaptiveZ * 0.7;
camera.lookAt(0, 0, 0);

const coinGeometry = new THREE.CylinderGeometry(1, 1, 0.2, 32);

// `turn` rotates the letter so that it stands upright for the camera once the coin has landed.
function createCoinFace(text, {face, rim, text: textColor}, turn) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, 2 * Math.PI);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.fillStyle = textColor;
  ctx.font = "bold 76px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.translate(64, 64);
  ctx.rotate(turn);
  ctx.fillText(text, 0, 4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const headsTexture = createCoinFace("H", coinColors.heads, Math.PI / 2);
const tailsTexture = createCoinFace("T", coinColors.tails, Math.PI / 2);

// Low metalness: without an environment map a metallic surface has nothing to reflect and renders almost black.
const goldMaterial = new THREE.MeshStandardMaterial({
  map: headsTexture,
  metalness: 0.1,
  roughness: 0.55
});
const silverMaterial = new THREE.MeshStandardMaterial({
  map: tailsTexture,
  metalness: 0.1,
  roughness: 0.55
});
const edgeMaterial = new THREE.MeshStandardMaterial({
  color: coinColors.edge,
  metalness: 0.1,
  roughness: 0.55
});

const coinMaterials = [edgeMaterial, goldMaterial, silverMaterial];


const coins = [];
const maxAnimate = rolls; // Animate all coins as requested

// Grid parameters for non-overlapping landing spots
const spacing = 2.5;

const cols = Math.ceil(Math.sqrt(maxAnimate));
const offset = ((cols - 1) * spacing) / 2;

for (let i = 0; i < maxAnimate; i++) {
  const isHeads = data[i] === "Heads";
  const coin = new THREE.Mesh(coinGeometry, coinMaterials);
  
  // Grid position (row, col) with jitter
  const gridX = (i % cols) * spacing - offset;
  const gridZ = Math.floor(i / cols) * spacing - offset;
  const jitterX = (Math.random() - 0.5) * 1;
  const jitterZ = (Math.random() - 0.5) * 1;
  
  const targetX = gridX + jitterX;
  const targetZ = gridZ + jitterZ;

  // Start positions (high above target)
  coin.position.set(targetX, 15 + Math.random() * 20, targetZ);

  coin.rotation.set(
    Math.random() * Math.PI,
    Math.random() * Math.PI,
    Math.random() * Math.PI
  );

  const velocity = -0.1 - Math.random() * 0.1;
  const rotationSpeed = {
    x: (Math.random() - 0.5) * 0.2,
    y: (Math.random() - 0.5) * 0.2,
    z: (Math.random() - 0.5) * 0.2
  };
  
  scene.add(coin);
  coins.push({
    mesh: coin,
    vel: velocity,
    rot: rotationSpeed,
    landingY: 0.1, // Half of cylinder height (0.2)
    landed: false,
    targetRotX: isHeads ? 0 : Math.PI,
    targetRotZ: 0 // Keep H/T upright
  });
}

let frame = 0;
function animate() {
  frame++;
  let allLanded = true;
  coins.forEach(c => {
    if (!c.landed) {
      c.mesh.position.y += c.vel;
      c.mesh.rotation.x += c.rot.x;
      c.mesh.rotation.y += c.rot.y;
      c.mesh.rotation.z += c.rot.z;
      
      if (c.mesh.position.y <= c.landingY) {
        c.mesh.position.y = c.landingY;
        c.mesh.rotation.set(c.targetRotX, 0, c.targetRotZ); // Flat and upright
        c.landed = true;
      } else {
        allLanded = false;
      }
    }
  });

  renderer.render(scene, camera);
  if (!allLanded && frame < 1000) {
    requestAnimationFrame(animate);
  }
}

animate();

invalidation.then(() => {
  renderer.dispose();
  scene.clear();
});

```

Here are the results of our simulation:

```js
Plot.plot({
y: {
  grid: true, 
  label: "Count"},
x: {
  domain: ["Heads", "Tails"],
  label: "Outcome"},
marks: [
  Plot.barY(flatCounts, {x: "face", y: "count", fill: "steelblue"}),
  Plot.ruleY([rolls / 2], {stroke: "red", strokeDasharray: "4", strokeWidth: 2, title: "Expected (Fair)"})]})
```

### Expected Count

The red line shows the expected count for a perfectly fair coin: 

> ${tex`n \cdot \Pr(\text{Heads}) = n \cdot \frac{1}{2} = \frac{n}{2}`}

As you increase ${tex`n`}, the actual counts should cluster more closely around this line relative to the total size.

## Is the Coin Rigged?

Let's assume we have three coins, A, B, and C.

### "Coin A" Simulation

```js
const THREE_SIM = await import("https://esm.sh/three@0.160.0");

function createSimIcon(text, {face, rim, text: textColor}, turn) {
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, 2 * Math.PI);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.fillStyle = textColor;
  ctx.font = "bold 76px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.translate(64, 64);
  ctx.rotate(turn);
  ctx.fillText(text, 0, 4);
  const texture = new THREE_SIM.CanvasTexture(canvas);
  texture.colorSpace = THREE_SIM.SRGBColorSpace;
  return texture;
}

const headTex = createSimIcon("H", coinColors.heads, Math.PI / 2);
const tailTex = createSimIcon("T", coinColors.tails, Math.PI / 2);
const edgeMatSetup = new THREE_SIM.MeshStandardMaterial({color: coinColors.edge, metalness: 0.1, roughness: 0.55});
const headMatSetup = new THREE_SIM.MeshStandardMaterial({map: headTex, metalness: 0.1, roughness: 0.55});
const tailMatSetup = new THREE_SIM.MeshStandardMaterial({map: tailTex, metalness: 0.1, roughness: 0.55});
const simCoinGeo = new THREE_SIM.CylinderGeometry(1, 1, 0.2, 32);

function runCoinSim(container, data, invalidation) {
  const width = container.clientWidth || 640;
  const height = 250;
  
  const scene = new THREE_SIM.Scene();
  const camera = new THREE_SIM.PerspectiveCamera(45, width/height, 0.1, 1000);
  const renderer = new THREE_SIM.WebGLRenderer({antialias: true, alpha: true});
  renderer.setSize(width, height);
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  const light = new THREE_SIM.DirectionalLight(0xffffff, 2.4);
  light.position.set(5, 10, 7.5);
  scene.add(light);
  scene.add(new THREE_SIM.AmbientLight(0xffffff, 1.4));

  const coins = [];
  const spacing = 2.5;

  data.forEach((face, i) => {
    // Materials: [side, top, bottom] -> [edge, head, tail]
    // Note: CylinderGeometry faces are Side, Top, Bottom. 
    // We map: 0:Edge, 1:Top(Head), 2:Bottom(Tail)
    const coin = new THREE_SIM.Mesh(simCoinGeo, [edgeMatSetup, headMatSetup, tailMatSetup]);
    
    const x = i * spacing;
    coin.position.set(x, 15, 0); 
    coin.visible = false;
    
    // If Head: Top up (RotX=0). If Tail: Bottom up (RotX=PI)
    const targetRotX = face === "Heads" ? 0 : Math.PI;
    
    coins.push({
      mesh: coin,
      targetY: 0.1,
      finalX: x,
      targetRotX: targetRotX,
      state: 'waiting',  // waiting, falling, landed
      rotVel: {
         x: Math.random() * 0.2,
         z: Math.random() * 0.2
      }
    });
    scene.add(coin);
  });

  camera.position.set(0, 5, 12);
  camera.lookAt(0, 0, 0);

  let activeIndex = 0;
  let isRunning = true;
  let lastTime = 0;
  let nextDrop = 0;

  function animate(time) {
    if (!isRunning) return;
    
    // Drop logic
    if (activeIndex < coins.length && time > nextDrop) {
       coins[activeIndex].state = 'falling';
       coins[activeIndex].mesh.visible = true;
       activeIndex++;
       nextDrop = time + 300; // Drop every 300ms
    }

    // Update particles
    let moving = false;
    coins.forEach(c => {
       if (c.state === 'falling') {
         moving = true;
         c.mesh.position.y -= 0.5;
         c.mesh.rotation.x += c.rotVel.x;
         c.mesh.rotation.z += c.rotVel.z;
         
         if (c.mesh.position.y <= c.targetY) {
           c.mesh.position.y = c.targetY;
           c.state = 'landed';
           c.mesh.rotation.set(c.targetRotX, 0, 0);
         }
       }
    });

    // Camera follow
    // Follow the coin that is currently falling or just landed
    const targetIndex = Math.max(0, activeIndex - 1);
    const targetX = targetIndex * spacing;
    
    // Smooth pan
    const idealX = targetX;
    camera.position.x += (idealX - camera.position.x) * 0.05;
    
    // Ensure we are looking at the line
    camera.lookAt(camera.position.x, 0, 0);

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  invalidation.then(() => {
    isRunning = false;
    renderer.dispose();
    scene.clear();
  });
}
```

```js
const coinA_input = Inputs.range([1, 100], {value: 10, step: 1, label: "Tosses (Coin A)"});
const coinA_n = Generators.input(coinA_input);
view(coinA_input);
```

```js
const dataA = Array.from({length: coinA_n}, () => Math.random() < 0.2 ? "Heads" : "Tails"); // Rigged Tails
const containerA = html`<div style="width: 100%; height: 250px; background: var(--theme-background); border-radius: 8px; overflow: hidden;"></div>`;
display(containerA);
runCoinSim(containerA, dataA, invalidation);
```

Here is the summary of the simulation:

```js
const headsA = dataA.filter(d => d === "Heads").length;
const tailsA = dataA.filter(d => d === "Tails").length;
const flatCountsA = [{face: "Heads", count: headsA}, {face: "Tails", count: tailsA}];

display(Plot.plot({
  y: {grid: true, label: "Count"},
  x: {domain: ["Heads", "Tails"], label: "Outcome"},
  marks: [
    Plot.barY(flatCountsA, {x: "face", y: "count", fill: "steelblue"}),
    Plot.ruleY([coinA_n / 2], {stroke: "red", strokeDasharray: "4", strokeWidth: 2, title: "Expected (Fair)"})
  ]
}));
```

### "Coin B" Simulation

```js
const coinB_input = Inputs.range([1, 100], {value: 10, step: 1, label: "Tosses (Coin B)"});
const coinB_n = Generators.input(coinB_input);
view(coinB_input);
```

```js
const dataB = Array.from({length: coinB_n}, () => Math.random() < 0.5 ? "Heads" : "Tails"); // Fair
const containerB = html`<div style="width: 100%; height: 250px; background: var(--theme-background); border-radius: 8px; overflow: hidden;"></div>`;
display(containerB);
runCoinSim(containerB, dataB, invalidation);
```

Here is the summary of the simulation:

```js
const headsB = dataB.filter(d => d === "Heads").length;
const tailsB = dataB.filter(d => d === "Tails").length;
const flatCountsB = [{face: "Heads", count: headsB}, {face: "Tails", count: tailsB}];

display(Plot.plot({
  y: {grid: true, label: "Count"},
  x: {domain: ["Heads", "Tails"], label: "Outcome"},
  marks: [
    Plot.barY(flatCountsB, {x: "face", y: "count", fill: "steelblue"}),
    Plot.ruleY([coinB_n / 2], {stroke: "red", strokeDasharray: "4", strokeWidth: 2, title: "Expected (Fair)"})
  ]
}));
```

### "Coin C" Simulation

```js
const coinC_input = Inputs.range([1, 100], {value: 10, step: 1, label: "Tosses (Coin C)"});
const coinC_n = Generators.input(coinC_input);
view(coinC_input);
```

```js
const dataC = Array.from({length: coinC_n}, () => Math.random() < 0.8 ? "Heads" : "Tails"); // Rigged Heads
const containerC = html`<div style="width: 100%; height: 250px; background: var(--theme-background); border-radius: 8px; overflow: hidden;"></div>`;
display(containerC);
runCoinSim(containerC, dataC, invalidation);
```

Here is the summary of the simulation:

```js
const headsC = dataC.filter(d => d === "Heads").length;
const tailsC = dataC.filter(d => d === "Tails").length;
const flatCountsC = [{face: "Heads", count: headsC}, {face: "Tails", count: tailsC}];

display(Plot.plot({
  y: {grid: true, label: "Count"},
  x: {domain: ["Heads", "Tails"], label: "Outcome"},
  marks: [
    Plot.barY(flatCountsC, {x: "face", y: "count", fill: "steelblue"}),
    Plot.ruleY([coinC_n / 2], {stroke: "red", strokeDasharray: "4", strokeWidth: 2, title: "Expected (Fair)"})
  ]
}));
```

### Which Coin is Rigged?

If you had to guess which coin is rigged, which one would it be?

Hold on to your guess. We will [come back to it](#back-to-the-three-coins).

### Why Guessing Is Hard

Guessing is hard because a fair coin almost never lands on *exactly* half Heads.
Toss a fair coin ${tex`10`} times and you may well get ${tex`6`} or ${tex`7`} Heads, just by luck.
So a count that is far from 50/50 proves nothing on its own. The real question is:

> How far from 50/50 does the count have to be before "it was just luck" stops being a believable explanation?

### What Would a Fair Coin Do?

To answer that, we first need to know what luck alone looks like.

So let's take a coin we *know* is fair and repeat the same experiment many times:
toss it ${tex`10`} times, write down the number of Heads, start over.

Then we compare our own result with all of those results.
Say the coin we suspect gave us ${tex`7`} Heads out of ${tex`10`}.

```js
const fairForm = Inputs.form({
  n: Inputs.range([2, 100], {value: 10, step: 1, label: "Tosses per experiment (n)"}),
  k: Inputs.range([0, 100], {value: 7, step: 1, label: "Heads we observed (k)"}),
  reps: Inputs.range([100, 10000], {value: 1000, step: 100, label: "Experiments with a fair coin"})
});
const fairValues = Generators.input(fairForm);
view(fairForm);
```

```js
const fairRerun = view(Inputs.button("Run the experiments again"));
```

```js
fairRerun; // re-run this cell when the button is clicked
const fairN = fairValues.n;
const fairK = Math.min(fairValues.k, fairN);
const fairReps = fairValues.reps;
const fairDistance = Math.abs(fairK - fairN / 2);

// Each experiment: toss a fair coin fairN times, count the Heads.
const fairTally = new Array(fairN + 1).fill(0);
for (let r = 0; r < fairReps; r++) {
  let h = 0;
  for (let t = 0; t < fairN; t++) if (Math.random() < 0.5) h++;
  fairTally[h]++;
}
const fairBars = fairTally.map((count, heads) => ({
  heads,
  count,
  extreme: Math.abs(heads - fairN / 2) >= fairDistance
}));
const fairExtremeCount = d3.sum(fairBars, d => d.extreme ? d.count : 0);
const fairHigh = Math.ceil(fairN / 2 + fairDistance);
const fairLow = Math.floor(fairN / 2 - fairDistance);
```

```js
display(Plot.plot({
  height: 320,
  marginTop: 30,
  x: {
    label: "Heads in one experiment",
    ticks: fairN <= 20 ? d3.range(0, fairN + 1) : undefined,
    tickFormat: "d"
  },
  y: {grid: true, label: "Experiments (simulated)"},
  color: {
    domain: ["At least as extreme as ours", "Closer to the middle"],
    range: [colorExtreme, colorOrdinary],
    legend: true
  },
  marks: [
    Plot.rectY(fairBars, {
      x1: d => d.heads - 0.5,
      x2: d => d.heads + 0.5,
      y: "count",
      fill: d => d.extreme ? "At least as extreme as ours" : "Closer to the middle",
      insetLeft: 1,
      insetRight: 1,
      title: d => `${d.heads} Heads: ${d.count} of ${fairReps} experiments`,
      tip: true
    }),
    fairN <= 30
      ? Plot.text(fairBars.filter(d => d.extreme && d.count > 0), {x: "heads", y: "count", text: "count", dy: -8})
      : null,
    Plot.ruleY([0])
  ]
}));
```

```js
display(html`<p>Out of <b>${fairReps}</b> experiments with a fair coin, <b>${fairExtremeCount}</b> (${(100 * fairExtremeCount / fairReps).toFixed(1)}%) ended at least as far from the middle as our <b>${fairK}</b> Heads${
  fairDistance === 0
    ? html`. Our result is right in the middle, so every experiment counts.`
    : html`: that is <b>${fairHigh}</b> Heads or more, or <b>${fairLow}</b> Heads or fewer.`
}</p>`);
```

### The ${tex`p`}-Value as a Share

The share we just counted is the **${tex`p`}-value**:

> The ${tex`p`}-value is the share of fair-coin experiments that end up at least as extreme as ours.

The simulation gives an estimate that changes a little on every run.
The exact value for these settings is **${formatP(calculatePValue(fairN, fairK))}**, and [the math section](#the-math-behind-the-calculators) shows where it comes from.

A few things to try:

*   Set the observed Heads to ${tex`9`}. The orange bars nearly disappear: a fair coin rarely does that.
*   Set it to ${tex`5`} or ${tex`6`}. Almost everything is orange: a fair coin does that all the time.
*   Keep the same proportion but toss more: ${tex`70`} Heads out of ${tex`100`}. Still 70% Heads, yet now no fair coin gets anywhere near it.

### Why Count Both Ends?

The chart highlights the results on *both* ends. That is because a coin can be rigged in two directions:

1.  **Heads Bias:** The coin is rigged to show **Heads** more often than it should.
2.  **Tails Bias:** The coin is rigged to show **Tails** more often than it should.

We don't know in advance in which direction our coin is rigged, so a surprising number of Tails should make us just as suspicious as a surprising number of Heads.
In ${tex`10`} tosses, ${tex`3`} Heads is exactly as far from the middle as ${tex`7`} Heads, so both ends count.

This is called a **two-sided** (or two-tailed) test, and it is the one we use in this article.
If we only cared about one direction, we would count one end only: a **one-sided** test.

### The Vocabulary

Statisticians have names for the pieces we just used:

*   **Null Hypothesis** (${tex`H_0`}): the boring explanation. "The coin is fair, and whatever we saw was luck."
*   **${tex`p`}-value**: the probability of a result at least as extreme as ours, assuming ${tex`H_0`} is true.
*   **Significance Level** (${tex`\alpha`}): the line we draw, before the experiment, for "too rare to be luck". The usual choice is ${tex`0.05`}, or ${tex`5`}%.

### The Decision Rule

If the ${tex`p`}-value is at or below ${tex`\alpha`}, we **reject** ${tex`H_0`} and conclude the coin is **likely rigged**.
Otherwise we **fail to reject** ${tex`H_0`}: we don't have enough evidence against the fair coin. That is not the same as proving the coin is fair.

The line has a price. With ${tex`\alpha = 0.05`}, a perfectly fair coin still crosses it in up to ${tex`1`} experiment out of ${tex`20`}, and gets accused for nothing.
The other side of that number, ${tex`1 - \alpha = 95`}%, is called the **confidence level**.

### What the ${tex`p`}-Value Does Not Say

One caution: the ${tex`p`}-value is **not** the probability that the coin is fair.
It is computed by *assuming* the coin is fair.
So ${tex`p = 0.03`} does not mean "there is a ${tex`3`}% chance the coin is fair". It means "a fair coin would do this ${tex`3`}% of the time".

### Tipping Point Calculator

Enter your criteria below to find the **tipping point**: the number of Heads at which a fair coin stops being a believable explanation.

1.  **Confidence Level (${tex`1 - \alpha`}):** ${tex`95`}% means ${tex`\alpha = 0.05`}. We accept that a fair coin gets falsely accused at most ${tex`5`}% of the time.
2.  **Tosses (${tex`n`}):** The total number of tosses.

```js
const form = Inputs.form({
  confidence: Inputs.range([50, 99.9], {value: 95, step: 0.1, label: "Confidence Level (%)"}),
  n: Inputs.number([1, 10000], {value: 10, label: "Tosses (n)"})
});
const values = Generators.input(form);
view(form);
```

```js
const confidence = values.confidence;
const alpha = (100 - confidence) / 100;
const nCheck = values.n;
const pFair = 0.5;

const criticalValue = findCriticalValue(nCheck, pFair, alpha);
```

### Result

```js
const tippingHtml = criticalValue > nCheck
  ? html`<div style="display: flex; flex-direction: column; gap: 10px;">
<p style="margin: 0;">
For <b>${nCheck}</b> tosses, assuming a fair coin:
</p>
<p style="margin: 0;">
No result can reach the <strong>${confidence}%</strong> confidence level.
</p>
<p style="margin: 0;">
Even <b>${nCheck}</b> Heads out of ${nCheck} is something a fair coin does too often (p-value ${formatP(calculatePValue(nCheck, nCheck))}). You need more tosses.
</p></div>`
  : html`<div style="display: flex; flex-direction: column; gap: 10px;">
<p style="margin: 0;">
For <b>${nCheck}</b> tosses, assuming a fair coin:
</p>
<p style="margin: 0;">
If you see <b>Heads</b> appear <strong>${criticalValue}</strong> times or more (or <b>Tails</b> ${criticalValue} times or more),
</p>
<p style="margin: 0;">
We can say it is <b>rigged</b> at the <strong>${confidence}%</strong> confidence level.
</p></div>`;

display(html`
<div class="card" style="padding: 20px; border-left: 5px solid var(--theme-foreground-muted, #ccc); display: flex; flex-direction: column; gap: 10px;">
<h3 style="margin: 0; color: var(--theme-foreground-focus);">Verdict</h3>
${tippingHtml}
<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--theme-foreground-faintest); font-size: 0.8em; color: var(--theme-foreground-muted);">
Expected count for fair coin: ${(nCheck/2).toFixed(1)} <br/>
(p-value threshold: ≤ ${alpha.toFixed(3)})
</div>
</div>
`);
```

```js
display(criticalValue > nCheck
  ? html`<p>With so few tosses there are not enough possible outcomes for any of them to be rare. Whatever you see, you fail to reject the <b>Null Hypothesis</b>.</p>`
  : html`<p>If both the Heads count and the Tails count stay below ${criticalValue}, you cannot statistically claim the coin is rigged at the ${confidence}% confidence level. You fail to reject the <b>Null Hypothesis</b>.</p>`);
```

### Quick ${tex`p`}-Value Calculator

Here is the other way around, where we want to calculate the ${tex`p`}-value given a number of tosses and a number of Heads.

```js
const quickForm = Inputs.form({
  nQuick: Inputs.number([1, 10000], {value: 10, label: "Total Tosses (n)"}),
  kQuick: Inputs.number([0, 10000], {value: 7, label: "Observed Heads (k)"})
});
const quickValues = Generators.input(quickForm);
view(quickForm);
```

```js
const n2 = quickValues.nQuick;
const k2 = quickValues.kQuick;

const pValueResult = calculatePValue(n2, k2);
```

### ${tex`p`}-Value Result

```js
display(html`
<div class="card" style="padding: 20px; border-left: 5px solid var(--theme-foreground-muted, #ccc); display: flex; flex-direction: column; gap: 10px;">
<h3 style="margin: 0; color: var(--theme-foreground-focus);">${tex`p`}-Value Result</h3>

<p style="margin: 0;">
For <b>${k2}</b> heads in <b>${n2}</b> tosses:
</p>
<p style="margin: 0; font-size: 1.5em;">
${tex`p`}-value = <strong>${pValueResult.toFixed(4)}</strong>
</p>
<p style="margin: 0;">
Verdict: <b>${pValueResult <= 0.05 ? "Statistically Significant" : "Not Significant"}</b> (at ${tex`\alpha = 0.05`})
</p>
</div>
`);
```

### Back to the Three Coins

Now we can judge coins A, B and C with something better than a guess.
The table uses the tosses you made above, so it changes when you move those sliders.

```js
const threeCoins = [
  {name: "Coin A", heads: headsA, n: coinA_n},
  {name: "Coin B", heads: headsB, n: coinB_n},
  {name: "Coin C", heads: headsC, n: coinC_n}
].map(c => ({...c, p: calculatePValue(c.n, c.heads)}));

display(html`<table style="max-width: 640px;">
<thead><tr><th>Coin</th><th>Result</th><th>${tex`p`}-value</th><th>Verdict at ${tex`\alpha = 0.05`}</th></tr></thead>
<tbody>
${threeCoins.map(c => html`<tr>
  <td>${c.name}</td>
  <td>${c.heads} Heads in ${c.n} tosses</td>
  <td>${formatP(c.p)}</td>
  <td>${c.p <= 0.05 ? html`<b>Likely rigged</b>` : "Could be a fair coin"}</td>
</tr>`)}
</tbody>
</table>`);
```

Compare it with your guess, then check the answer.

<details>
<summary>Show how the three coins were really built</summary>

*   **Coin A** is rigged towards Tails: it lands on Heads only ${tex`20`}% of the time.
*   **Coin B** is fair.
*   **Coin C** is rigged towards Heads: it lands on Heads ${tex`80`}% of the time.

</details>

### Why Ten Tosses Are Not Enough

With only ${tex`10`} tosses each, the table is often wrong about A and C.
They are heavily rigged, yet ${tex`10`} tosses catch them only about ${tex`4`} times out of ${tex`10`}: a small experiment leaves luck a lot of room.
Give each coin ${tex`100`} tosses and they get caught practically every time.

And the fair Coin B? Now and then it gets accused anyway. That is the price of ${tex`\alpha`} we talked about: up to ${tex`1`} time in ${tex`20`}.

## From Coins to Medicine

A coin toss can represent any yes/no outcome that depends partly on luck.
Swap the words, and the same test answers the first question from the top of this article:

> Does a new drug *actually* cure a disease, or did patients get better on their own?

### The Drug as a Rigged Coin

Imagine a disease from which **half** of the patients recover within a week on their own, with no treatment at all.
A company claims its new drug improves those odds.

| The coin | The drug trial |
|---|---|
| One toss | One patient who takes the drug |
| Heads | The patient recovers within a week |
| Tails | The patient does not |
| The coin is fair | The drug does nothing: every patient still has a ${tex`50`}% chance of recovering |
| The coin is rigged | The drug changes the odds |
| ${tex`k`} Heads in ${tex`n`} tosses | ${tex`k`} recoveries among ${tex`n`} patients |

In other words, the drug promises to **rig the coin** in the patient's favor.
And the skeptic's answer, "those patients would have recovered anyway", is the **Null Hypothesis**.

### Same Recovery Rate, Opposite Verdicts

Say ${tex`10`} patients take the drug and ${tex`7`} recover.
${tex`70`}% instead of ${tex`50`}% sounds like a success.
But we already know this number: ${tex`7`} out of ${tex`10`} has a ${tex`p`}-value of ${tex`0.34`}.
Untreated patients would produce a result this far from 50/50 in one trial out of three. There is nothing to see yet.

Now say ${tex`100`} patients take it and ${tex`70`} recover. Still ${tex`70`}%.
This time the ${tex`p`}-value is about ${tex`0.00008`}: luck alone does this less than once in ${tex`10{,}000`} trials.

Same recovery rate, opposite verdicts. The only thing that changed is the number of patients.

### Run Your Own Trial

Here you get to play both roles.
As the one who built the simulation, you decide what the drug *really* does.
As the researcher, you only see who recovered, and have to judge from that.

```js
const drugForm = Inputs.form({
  n: Inputs.range([10, 200], {value: 10, step: 1, label: "Patients in the trial"}),
  rate: Inputs.range([50, 95], {value: 70, step: 1, label: "Recovery rate with the drug (%)"})
});
const drugValues = Generators.input(drugForm);
view(drugForm);
```

```js
const drugRerun = view(Inputs.button("Run another trial with the same settings"));
// Counts the trials. It lives in its own cell, so it survives every re-run of the trial below.
const drugTrialCounter = {count: 0};
```

Moving a slider already runs a new trial, with a new group of patients. The button runs one more trial with the same settings.

```js
drugRerun; // re-run this cell when the button is clicked
const drugN = drugValues.n;
const drugRate = drugValues.rate / 100;
const drugTrialNumber = ++drugTrialCounter.count;
const drugPatients = Array.from({length: drugN}, () => Math.random() < drugRate);
const drugRecovered = drugPatients.filter(d => d).length;
const drugP = calculatePValue(drugN, drugRecovered);

// How often does a trial of this size end up significant, given what the drug really does?
const drugCritical = findCriticalValue(drugN, 0.5, 0.05);
let drugDetect = 0;
for (let i = 0; i <= drugN; i++) {
  if (i >= drugCritical || i <= drugN - drugCritical) drugDetect += binomialPMF(i, drugN, drugRate);
}
```

```js
const dotStyle = recovered => `display: inline-block; box-sizing: border-box; width: 14px; height: 14px; border-radius: 50%; border: 2px solid ${recovered ? colorOrdinary : "var(--theme-foreground-faint)"}; background: ${recovered ? colorOrdinary : "transparent"};`;

display(html`
<div class="card" style="padding: 20px; border-left: 5px solid var(--theme-foreground-muted, #ccc); display: flex; flex-direction: column; gap: 10px;">
<h3 style="margin: 0; color: var(--theme-foreground-focus);">What the researcher sees</h3>
<div style="font-size: 0.8em; color: var(--theme-foreground-muted);">Trial number ${drugTrialNumber}, with ${drugN} new patients.</div>
<div style="display: flex; flex-wrap: wrap; gap: 4px; max-width: 560px;">
${drugPatients.map(r => html`<span title="${r ? "Recovered" : "Did not recover"}" style="${dotStyle(r)}"></span>`)}
</div>
<div style="font-size: 0.8em; color: var(--theme-foreground-muted); display: flex; gap: 16px; align-items: center;">
<span><span style="${dotStyle(true)} vertical-align: middle;"></span> recovered</span>
<span><span style="${dotStyle(false)} vertical-align: middle;"></span> did not recover</span>
</div>
<p style="margin: 0;">
<b>${drugRecovered}</b> of <b>${drugN}</b> patients recovered (${(100 * drugRecovered / drugN).toFixed(0)}%). Without any drug we would expect about ${(drugN / 2).toFixed(drugN % 2 ? 1 : 0)}.
</p>
<p style="margin: 0; font-size: 1.5em;">
${tex`p`}-value = <strong>${formatP(drugP)}</strong>
</p>
<p style="margin: 0;">
Verdict: <b>${drugP <= 0.05 ? "Statistically Significant" : "Not Significant"}</b> (at ${tex`\alpha = 0.05`}). ${drugP <= 0.05 ? "Luck alone rarely does this." : "This could easily be luck."}
</p>
<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--theme-foreground-faintest); font-size: 0.8em; color: var(--theme-foreground-muted);">
${drugValues.rate === 50
  ? html`What the researcher cannot see: this drug does nothing. A trial with ${drugN} patients still calls it significant ${(100 * drugDetect).toFixed(1)}% of the time.`
  : html`What the researcher cannot see: this drug really lifts recovery from 50% to ${drugValues.rate}%. A trial with ${drugN} patients notices that ${(100 * drugDetect).toFixed(0)}% of the time.`}
</div>
</div>
`);
```

A few things to try:

*   Leave the drug at ${tex`70`}% with ${tex`10`} patients and run several trials. The drug truly works, and still most trials cannot tell it apart from luck.
*   Raise the patients to ${tex`100`}. Now nearly every trial catches it.
*   Set the drug to ${tex`50`}%, a drug that does nothing, and keep running trials. Every so often one of them comes out "significant" anyway. This is the false alarm that ${tex`\alpha = 0.05`} allows.
*   Set the drug to ${tex`63`}% with ${tex`10`} patients and click the button until a trial comes out "significant". Then look at the recovery rate in that trial. [The next section](#trying-until-it-works) explains what you will see.

### Trying Until It Works

Click the button enough times and sooner or later a trial comes out "Statistically Significant", whatever the drug really does.

```js
const drugPct = x => x > 0.995 ? "more than 99%" : `${(100 * x).toFixed(x < 0.1 ? 1 : 0)}%`;
const drugAtLeastOnce = trials => 1 - Math.pow(1 - drugDetect, trials);

display(html`<p>With the settings above (<b>${drugN}</b> patients, recovery rate <b>${drugValues.rate}%</b>), one trial comes out significant <b>${drugPct(drugDetect)}</b> of the time. Run <b>20</b> trials and the chance that at least one of them is significant is <b>${drugPct(drugAtLeastOnce(20))}</b>. Run <b>50</b> trials and it is <b>${drugPct(drugAtLeastOnce(50))}</b>.</p>`);
```

The same happens with a drug that does nothing.
With ${tex`10`} patients, such a drug passes the test in ${tex`2.1`}% of the trials. Run ${tex`50`} trials and the chance that at least one of them passes is ${tex`66`}%.

The ${tex`p`}-value describes **one** attempt, planned in advance.
If we make many attempts and then report only the one that passed, "luck does this at most ${tex`1`} time in ${tex`20`}" is no longer true: we gave luck many chances.
Reporting only the attempt that passed is called **${tex`p`}-hacking**.

#### The Forms of ${tex`p`}-Hacking

Repeating a whole trial many times is expensive, so in real research ${tex`p`}-hacking usually takes other forms.
They all have the same effect: luck gets more than one chance.

*   **Stopping when the result looks good.** The researchers check the data after every new patient, and stop the trial at the moment the ${tex`p`}-value drops below ${tex`0.05`}.
*   **Measuring many things.** They follow ${tex`20`} symptoms, and report the one symptom that came out significant.
*   **Searching in subgroups.** The drug shows nothing for all the patients together, but it shows something for women over ${tex`50`}, so the report is about them.
*   **Trying several analyses.** They remove a few "unusual" patients, or change the statistical test, until the result passes.

#### Publication Bias

There is a related problem in which nobody cheats.
Many teams run one honest trial each. The journals publish mostly the trials that came out significant.
The reader sees the one trial that passed and never sees the others. This is called **publication bias**.

#### Small Trials That Pass Exaggerate

With ${tex`10`} patients, the only way to pass the test is to have ${tex`9`} or ${tex`10`} recoveries (or ${tex`0`} or ${tex`1`}).
So when a drug that really lifts the recovery rate to ${tex`63`}% passes a small trial, that trial almost always shows ${tex`90`}% or ${tex`100`}%.
A small trial can pass only by showing a very large effect. When the real effect is modest, the trials that pass exaggerate it.

#### The Defence: Decide Before You Look

The usual defence is **pre-registration**.
Before the trial starts, the researchers publish how many patients they will include, what they will measure, and how they will analyze the results.
After that, a result that was chosen because it looked good is easy to notice.

### What the Coin Leaves Out

The coin made one thing easy for us: we *knew* that a fair coin lands on Heads half of the time.
A real trial does not have that advantage, and a few more things change once patients are involved:

*   **Nobody knows the untreated recovery rate exactly.** It depends on the patients, the hospital, the season. So a real trial does not compare the drug with a known ${tex`50`}%. It splits the patients in two groups, gives one the drug and the other a placebo, and compares the two. That is two coins tested against each other, not one coin against a known standard.
*   **Significant does not mean important.** With enough patients, even a tiny effect becomes statistically significant: ${tex`5{,}100`} recoveries among ${tex`10{,}000`} patients (${tex`51`}% instead of ${tex`50`}%) already has a ${tex`p`}-value below ${tex`0.05`}. The ${tex`p`}-value tells us an effect is probably there. It says nothing about how big it is.
*   **The ${tex`p`}-value is not the chance that the drug works.** Just like with the coin, it is computed by assuming the drug does nothing.

## The Math Behind the Calculators

To understand how the **tipping point** or ${tex`p`}-value is calculated, let's consider **only** the following example:

> Out of ${tex`10`} coin flips, we got ${tex`7`} **Heads**.

Then we ask ourselves:

> If the coin is fair (no bias towards any of the sides), what is the probability of it landing on that many **Heads** in ${tex`10`} tosses?

For landing on Heads, remember the probability formula: 

> ${tex`\Pr(\text{Heads}) = \frac{\text{Number of favorable outcomes}}{\text{Total number of possible outcomes}} = \frac{1}{2}`}

### Which Results Count as Extreme?

To find the ${tex`p`}-value, we don't just look at the probability of the result we got, i.e. ${tex`7`} **Heads**. 
We have to look at how likely it is to get a result at least as **extreme** as the one we observed.

If **extreme** means straying far away from the expected average (the average would be ${tex`10 \cdot \frac{1}{2} = 5`} **Heads**), then:

> Which other outcomes would be considered more extreme than getting ${tex`7`} **Heads**?

To calculate the ${tex`p`}-value (remember, this is a two-sided test) we need the probability of the result we got (${tex`7`}) plus the probability of anything more extreme.

So, on the _high side_ (lots of Heads), we care about the probability of getting ${tex`7`}, ${tex`8`}, ${tex`9`}, or ${tex`10`} **Heads**.

But we also have to consider the _low side_. 
If the coin were rigged to favor **Tails**, we would see very few **Heads**.

> If ${tex`7`} Heads is "${tex`2`} steps" away from the average of ${tex`5`}, what number of Heads would be "${tex`2`} steps" away on the lower side?

Since the average is ${tex`5`}, getting ${tex`3`} **Heads** is just as "extreme" (${tex`2`} steps away) as getting ${tex`7`} **Heads**, just in the opposite direction.

```js
const waysBars = d3.range(0, 11).map(heads => ({
  heads,
  ways: combinations(10, heads),
  extreme: Math.abs(heads - 5) >= 2
}));

display(Plot.plot({
  height: 320,
  marginTop: 30,
  x: {label: "Heads in 10 tosses", ticks: d3.range(0, 11), tickFormat: "d"},
  y: {grid: true, label: "Number of sequences (out of 1024)"},
  color: {
    domain: ["At least as extreme as 7 Heads", "Closer to the middle"],
    range: [colorExtreme, colorOrdinary],
    legend: true
  },
  marks: [
    Plot.rectY(waysBars, {
      x1: d => d.heads - 0.5,
      x2: d => d.heads + 0.5,
      y: "ways",
      fill: d => d.extreme ? "At least as extreme as 7 Heads" : "Closer to the middle",
      insetLeft: 1,
      insetRight: 1,
      title: d => `${d.heads} Heads: ${d.ways} of the 1024 possible sequences`,
      tip: true
    }),
    Plot.text(waysBars, {x: "heads", y: "ways", text: "ways", dy: -8}),
    Plot.ruleX([5], {stroke: "red", strokeDasharray: "4", strokeWidth: 2}),
    Plot.ruleY([0])
  ]
}));
```

The chart shows every result ${tex`10`} tosses can give. The red line marks the average, and the number above each bar says how many different sequences of Heads and Tails lead to that result (we will compute those numbers in a moment).
The orange bars are the results at least ${tex`2`} steps away from the average, on either side.

This is why we call it a two-sided/two-tailed test: we care about extremes on both ends because the coin could be rigged to favor **Heads** **OR** **Tails**.

To find the ${tex`p`}-value, we need to add up the probabilities of all these extreme outcomes:

1. High side: ${tex`7`}, ${tex`8`}, ${tex`9`}, ${tex`10`} **Heads**
2. Low side: ${tex`3`}, ${tex`2`}, ${tex`1`}, ${tex`0`} **Heads**

Because the fair coin (${tex`\Pr(\text{Heads})=\Pr(\text{Tails})=0.5`}) is symmetric, the probability of the _high side_ is identical to the probability of the low side.
We can just calculate the probability for the _high side_ (${tex`7`}, ${tex`8`}, ${tex`9`}, ${tex`10`}) and double it.

### The Probability of Exactly 7 Heads

> How to calculate the probability of getting exactly ${tex`7`} Heads in ${tex`10`} tosses?

First, we consider the probability of getting exactly ${tex`7`} Heads in ${tex`10`} tosses:

> ${tex`\Pr(\text{7 Heads}) = ?`}

We're missing two pieces.

> ${tex`\Pr(\text{7 Heads}) = \square \cdot \square`}

#### First Piece: One Specific Sequence

The first piece is the probability of *one specific sequence* with ${tex`7`} Heads, for example `H H H H H H H T T T`.
We tossed the coin ${tex`10`} times, so if we got ${tex`7`} Heads, we also got ${tex`3`} Tails.
Every single toss has a probability of ${tex`0.5`}, whichever side it shows, and the tosses don't influence each other, so we multiply:

> ${tex`0.5^7 \times 0.5^3 = 0.5^{10}`}

The formula looks like:

> ${tex`\Pr(\text{7 Heads}) = \square \cdot 0.5^{10}`}

#### Second Piece: The Number of Sequences

The second piece is the number of such sequences: the number of ways to arrange ${tex`7`} Heads in ${tex`10`} tosses.

The **Heads** don't have to appear first. They could be mixed in (e.g., `H T H T H H H H T H`). 

Let's consider this simulation, where we can see the different ways to arrange ${tex`7`} **Heads** and ${tex`3`} **Tails**.

Use the inputs to change the number of **Heads** and **Tails** and the number of shuffles.

```js
const shuffleForm = Inputs.form({
  heads: Inputs.range(
    [1, 15], 
    {
      value: 7, 
      step: 1, 
      label: "Heads Count"
    }),
  tails: Inputs.range(
    [1, 15], 
    {
      value: 3, 
      step: 1, 
      label: "Tails Count"
    }),
  shuffles: Inputs.range(
    [1, 20], 
    {
      value: 5, 
      step: 1, 
      label: "Shuffles"
    })
});
const shuffleValues = Generators.input(shuffleForm);
view(shuffleForm);
```

```js
const {heads, tails, shuffles} = shuffleValues;

// Create container
const height = 180;
const container = display(html`<div style="height: ${height}px; width: 100%; position: relative; overflow: hidden; background: var(--theme-background-alt); border: 1px solid var(--theme-foreground-faintest); border-radius: 8px;"></div>`);

// Graphics helpers
const createCoinImg = (text, bg, fg) => {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.beginPath();
  ctx.arc(size/2, size/2, size/2 - 2, 0, 2*Math.PI);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#b0b0b0";
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, size/2, size/2);
  return canvas.toDataURL();
};
const gold = "#ffd700";
const silver = "#888888";
const imgH = createCoinImg("H", gold, silver);
const imgT = createCoinImg("T", silver, gold);

// Setup items
const coinSize = 40;
const gap = 10;
const totalCoins = heads + tails;
const w = width || container.clientWidth || 600; 
const totalW = totalCoins * (coinSize + gap) - gap;
const startX = Math.max(10, (w - totalW) / 2);

let items = [];
for(let i=0; i<heads; i++) items.push({type: "H", src: imgH});
for(let i=0; i<tails; i++) items.push({type: "T", src: imgT});

// Render initial DOM
const els = items.map((item, i) => {
  const el = document.createElement("img");
  el.src = item.src;
  el.style.position = "absolute";
  el.style.width = coinSize + "px";
  el.style.height = coinSize + "px";
  el.style.top = (height - coinSize)/2 + "px";
  el.style.left = (startX + i * (coinSize + gap)) + "px";
  container.appendChild(el);
  return {el, ...item, idx: i, currentLeft: (startX + i * (coinSize + gap))};
});

// Animation Loop
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await sleep(500);

  for(let k=0; k<shuffles; k++) {
    if(!container.isConnected) break; // Stop if removed
    
    // Pick two distinct indices
    const idx1 = Math.floor(Math.random() * els.length);
    let idx2 = Math.floor(Math.random() * els.length);
    while(idx1 === idx2 && els.length > 1) {
       idx2 = Math.floor(Math.random() * els.length);
    }
    
    if(idx1 !== idx2) {
      const iMin = Math.min(idx1, idx2);
      const iMax = Math.max(idx1, idx2);
      const el1 = els[iMin];
      const el2 = els[iMax];
      
      const startL1 = el1.currentLeft;
      const startL2 = el2.currentLeft;
      const dist = startL2 - startL1;
      
      const duration = 600;
      const startTime = performance.now();
      
      while(true) {
        const now = performance.now();
        let p = (now - startTime) / duration;
        if(p > 1) p = 1;
        
        // Easing (easeInOutQuad)
        const t = p < 0.5 ? 2*p*p : 1 - Math.pow(-2*p + 2, 2) / 2;
        
        // Arc motion: el1 goes UP (negative Y), el2 goes DOWN (positive Y)
        const arcH = 40;
        const y1 = -Math.sin(t * Math.PI) * arcH;
        const y2 = Math.sin(t * Math.PI) * arcH;
        
        const curL1 = startL1 + dist * t;
        const curL2 = startL2 - dist * t;
        
        el1.el.style.left = curL1 + "px";
        el1.el.style.transform = `translateY(${y1}px)`;
        
        el2.el.style.left = curL2 + "px";
        el2.el.style.transform = `translateY(${y2}px)`;
        
        if(p === 1) break;
        await new Promise(r => requestAnimationFrame(r));
      }
      
      // Update logical state
      el1.currentLeft = startL2;
      el2.currentLeft = startL1;
      
      // Swap in array
      els[iMin] = el2;
      els[iMax] = el1;
      
      await sleep(200);
    }
  }
})();
```

Back to the math.

> We need to count how many different "shuffles" or ways there are to get ${tex`7`} **Heads** out of ${tex`10`}.

Since we have ${tex`10`} tosses and want to choose which ${tex`7`} of them are **Heads** (and the rest will be **Tails**), we need to calculate the unique arrangements of coins.
This is called a combination: it's an arrangement where the order doesn't matter. 
The formula is called the "binomial coefficient" (for some historical reasons we won't go into here).
It is also known as combinations or choices: 

> ${tex`C_n^k=\binom{n}{k} = \frac{n!}{k!(n-k)!}`}

We read it as "how many ways can we choose ${tex`k`} objects out of ${tex`n`}" objects.

For ${tex`7`} Heads out of ${tex`10`} that gives ${tex`\binom{10}{7} = 120`}, the number above the bar for ${tex`7`} in the chart.

So the final formula is:

> ${tex`\Pr(\text{7 Heads}) = \binom{10}{7} \times \left(\frac{1}{2}\right)^{10} = 120 \times (0.5)^{10} \approx 0.117`}

### Adding 8, 9 and 10 Heads

Now we consider the other extreme cases:

1. 8 Heads and 2 Tails, i.e. ${tex`\Pr(\text{8 Heads})`}
2. 9 Heads and 1 Tail, i.e. ${tex`\Pr(\text{9 Heads})`}
3. 10 Heads and 0 Tails, i.e. ${tex`\Pr(\text{10 Heads})`}

We observe that the second part of the formula is the same for all cases: 

> ${tex`{0.5}^{8} \cdot {0.5}^{2} = {0.5}^{9} \cdot {0.5}^{1} = {0.5}^{10} \cdot {0.5}^{0} = {0.5}^{10}`}

> ${tex`\Pr(\text{8 Heads}) = \square \times {0.5}^{10}`}

> ${tex`\Pr(\text{9 Heads}) = \square \times {0.5}^{10}`}

> ${tex`\Pr(\text{10 Heads}) = \square \times {0.5}^{10}`}

The first part of the formula is different:

1. the number of combinations of ${tex`8`} out of ${tex`10`}, ${tex`\binom{10}{8} = 45`}
2. the number of combinations of ${tex`9`} out of ${tex`10`}, ${tex`\binom{10}{9} = 10`}
3. the number of combinations of ${tex`10`} out of ${tex`10`}, ${tex`\binom{10}{10} = 1`}

So let's sum up all the ways to get a result **at least as extreme as ${tex`7`} Heads** on the _high side_:

> ${tex`\Pr(\text{at least 7 Heads}) = \\ \Pr(\text{7 Heads}) + \Pr(\text{8 Heads}) + \Pr(\text{9 Heads}) + \Pr(\text{10 Heads})`} 

> ${tex`= \binom{10}{7} \times (0.5)^{10} + \binom{10}{8} \times (0.5)^{10} + \binom{10}{9} \times (0.5)^{10} + \binom{10}{10} \times (0.5)^{10}`}

> ${tex`= (120 + 45 + 10 + 1) \times (0.5)^{10} = 176 \times (0.5)^{10}`}

> ${tex`\Pr(\text{at least 7 Heads}) = 176 \times (0.5)^{10}`}

### Doubling for the Low Side

Since it is a symmetric two-tailed test, the ways for the _low side_ are the same. 

> ${tex`\Pr(\text{at most 3 Heads}) = \Pr(\text{at least 7 Heads})`}

> ${tex`\Pr(\text{at most 3 Heads}) + \Pr(\text{at least 7 Heads}) = 2 \times 176 \times (0.5)^{10} = 0.34375`}

This is the two-tailed ${tex`p`}-value.

### Reading the Result

The ${tex`p`}-value is ${tex`34.4\%`}, which is bigger than ${tex`5\%`}, so we fail to reject ${tex`H_0`}.

Here is what that number tells us: 
If you had a perfectly fair coin and repeated this ${tex`10`}-toss experiment many times,
you would see a result this extreme (or more extreme) about **${tex`34.4`}% of the time** just by pure luck.

In statistics, we need a standard to decide if an event is "rare enough" to reject our assumption that the coin is fair.
This standard is called the **Significance Level** (symbol: ${tex`\alpha`}), and it is commonly set at **${tex`0.05`}** (${tex`5`}%).

* If the ${tex`p`}-value is **at or below ${tex`\alpha`}**, the event is so rare that we reject the **Null Hypothesis** (we say the coin is likely rigged).
* If the ${tex`p`}-value is **greater than ${tex`\alpha`}**, the event could easily happen by chance, so we fail to reject the **Null Hypothesis** (the coin could well be fair).

### The one-tailed ${tex`p`}-value

The one-tailed ${tex`p`}-value is the probability of getting a result as extreme as or more extreme than the observed result, in one direction only.

Suppose we only suspect the coin of being rigged towards **Heads**. Then only the _high side_ counts:

> ${tex`\Pr(\text{at least 7 Heads}) = 176 \times (0.5)^{10} \approx 0.1719`}

For a fair coin this is exactly half of the two-tailed ${tex`p`}-value.

### Generic Formula for Two-Tailed ${tex`p`}-Value

Assuming we observed more heads than average (so ${tex`k > \frac{n}{2}`}), the formula for the two-tailed ${tex`p`}-value is:

```tex
{p}\text{-value} = 2 \times \sum_{i=k}^{n} \binom{n}{i} 0.5^n
```

This literally translates to: 

> Calculate the probability for ${tex`i`} heads, where ${tex`i`} starts at your result ${tex`k`} and goes up to ${tex`n`}. Add them all up. Then double it.

### Another Approach for Doing the Math

As some of you have noticed, the problem can also be reduced to:

> ${tex`\Pr(\text{at least 7 Heads}) = \frac{\text{number of ways to get at least 7 Heads}}{\text{total number of possible outcomes}}`}

The **number of ways to get at least 7 Heads** are the sum of the combinations of ${tex`7`}, ${tex`8`}, ${tex`9`}, and ${tex`10`}, i.e. ${tex`\binom{10}{7} + \binom{10}{8} + \binom{10}{9} + \binom{10}{10}`}.

#### Counting Every Possible Outcome

The **total number of possible outcomes** for ${tex`10`} tosses is the number of strings of this type:

> `HHHHHHHHHH`
>
> `HHHHHHHHHT`
>
> `HHHHHHHHTH`
>
> ...
>
> `TTTTTTTTTT`

This is the same as binary numbers from ${tex`0`} to ${tex`1023`}.
If we replace `H` with `0` and `T` with `1`:

> `0000000000`
>
> `0000000001`
>
> `0000000010`
>
> ...
>
> `1111111111`

This is the same as ${tex`2^{10}`}, i.e. ${tex`1024`}. 

Therefore we have all the variables for the formula:

1. **Outcomes as extreme as ours (or more):** ${tex`352`} (we calculated this by adding up the ways for both tails).
2. **Total possible outcomes:** ${tex`1024`}

To find the **${tex`p`}-value**, we just divide the number of specific outcomes by the total number of possible outcomes.
Start with one tail:

> ${tex`\Pr(\text{at least 7 Heads}) = \frac{176}{1024} \approx 0.1719`}

Then for the other tail:

> ${tex`\Pr(\text{at most 3 Heads}) = \Pr(\text{at least 7 Heads}) = \frac{176}{1024} \approx 0.1719`}

And in the end we add them up:

> ${tex`\Pr(\text{at most 3 Heads}) + \Pr(\text{at least 7 Heads}) = \frac{176}{1024} + \frac{176}{1024} = \frac{352}{1024} \approx 0.3438`}

This is the chart from the beginning of this section, read out loud: the orange bars hold ${tex`352`} of the ${tex`1024`} sequences.
It is also what the simulation in [What Would a Fair Coin Do?](#what-would-a-fair-coin-do) was estimating, by trying the experiment many times instead of counting.

## Computing the ${tex`p`}-Value in Different Programming Languages

All three examples compute the two-tailed ${tex`p`}-value for our running example, ${tex`7`} Heads in ${tex`10`} tosses, and should print ${tex`0.34375`}.

### R

`R` is a statistical programming language that is great for statistics and data analysis.

The code:
```r
n <- 10
k <- 7
binom.test(k,n,p=0.5,alternative='two.sided')
```

In a Docker friendly one liner:

```powershell
docker run --rm r-base Rscript -e "n<-10; k<-7; res<-binom.test(k,n,p=0.5,alternative='two.sided'); cat(sprintf('n=%d k=%d p-value=%g\n',n,k,res`$p.value))"
```

### Julia

`Julia` is a high-level, high-performance dynamic programming language for technical computing.

```julia
import Pkg
Pkg.activate(; temp=true)
Pkg.add("HypothesisTests")

using HypothesisTests
pvalue(BinomialTest(7, 10, 0.5))
```

In a Docker friendly one liner:

```powershell
docker run --rm julia:1.9.3 julia -e 'import Pkg; Pkg.activate(; temp=true); Pkg.add(\"HypothesisTests\"); using HypothesisTests; println(pvalue(BinomialTest(7, 10, 0.5)))'
```

### Python

With `scipy`:

```python
from scipy.stats import binomtest

n = 10
k = 7

print(binomtest(k, n, p=0.5, alternative="two-sided").pvalue)
```

With nothing but the standard library, following the formula from the math section word for word (it assumes ${tex`k > \frac{n}{2}`}):

```python
from math import comb

n = 10
k = 7

p_value = 2 * sum(comb(n, i) for i in range(k, n + 1)) / 2**n
print(p_value)
```

In a Docker friendly one liner:

```powershell
docker run --rm python:3.12-alpine python -c "from math import comb; n=10; k=7; print(2 * sum(comb(n, i) for i in range(k, n + 1)) / 2**n)"
```

## Further Reading

### Binomial Tests

Binomial tests are a type of statistical test that is used to determine if there is a significant difference between the expected and observed number of successes in a sample.

Why is it called "binomial"? Because it is based on the binomial distribution, which is a probability distribution that models the number of successes in a fixed number of independent Bernoulli trials.

References:

1. [Wikipedia: Binomial Test](https://en.wikipedia.org/wiki/Binomial_test)
2. [Wikipedia: Binomial Distribution](https://en.wikipedia.org/wiki/Binomial_distribution)

### Two-tailed vs One-tailed Tests

In the coin toss example, we used a two-tailed test because we were interested in both extreme events (high tails and low tails), corresponding to the coin either being rigged for Heads or Tails.

If we want to limit the test to one tail, we need to decide which tail we are interested in. 

If testing heads bias (the alternative is ${tex`\Pr(\text{Heads})>0.5`}):
> ${tex`P(K\geq k\mid H_0)`}

If testing tails bias (the alternative is ${tex`\Pr(\text{Heads})<0.5`}):
> ${tex`P(K\leq k\mid H_0)`}

For the two-tailed test, the formula can be written in a compact, general form.

Under ${tex`H_0`}, the number of heads ${tex`K`} follows a binomial distribution:
> ${tex`K\sim \mathrm{Binomial}(n,0.5)`}

The ${tex`p`}-value is:

> ${tex`P(|K-n/2|\geq |k-n/2|\mid H_0)`}
