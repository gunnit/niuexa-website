// One bag per unit in the simulated Via Nove stock. The initial estimate is in the HTML.
(() => {
  const stock = document.querySelector('.retail-stock');
  const units = Number(stock.dataset.stock);
  const weeks = Number(stock.dataset.weeks);
  const sales = document.getElementById('weekly-sales');
  const value = document.getElementById('weekly-value');
  const sold = document.getElementById('sold');
  const left = document.getElementById('left');
  const grid = stock.querySelector('.retail-bags');
  const bag = `<svg viewBox="0 0 32 30" fill="currentColor">
    <path d="M10 12V8a6 6 0 0 1 12 0v4" fill="none" stroke="currentColor" stroke-width="2.6"/>
    <path d="M4 10Q4 9 6 9h20q2 0 2 1l2 16q0 2-2 2H4q-2 0-2-2Z"/>
    <path class="sale-check" d="m10 18 4 4 8-8" fill="none" stroke="white" stroke-width="2.5"/>
  </svg>`;
  grid.innerHTML = bag.repeat(units);

  function update() {
    const projected = Math.min(units, sales.valueAsNumber * weeks);
    value.textContent = sales.value;
    sold.textContent = projected;
    left.textContent = units - projected;
    Array.from(grid.children).forEach((icon, index) => {
      icon.classList.toggle('sold', index < projected);
    });
  }

  sales.addEventListener('input', update);
  document.getElementById('stock-hint').hidden = false;
  document.querySelector('.retail-controls').hidden = false;
  update();
})();
