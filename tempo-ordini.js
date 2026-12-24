// A local exercise with fictional data. Only the number of exceptions varies.
(() => {
  const demo = document.getElementById('simulatore');
  if (!demo) return;
  const input = demo.querySelector('#ordini-da-correggere');
  const count = demo.querySelector('#quanti-ordini');
  const assisted = demo.querySelector('#tempo-assistito');
  const extra = demo.querySelector('#tempo-extra');
  const result = demo.querySelector('#tempo-risultato');
  const orders = Number(input.max);
  const manualMinutes = orders * 8;
  const fixedMinutes = orders * (3 + 2);
  const correctionMinutes = 6;
  const maximum = fixedMinutes + orders * correctionMinutes;
  const width = minutes => (100 * minutes / maximum) + '%';
  demo.querySelector('.tempo-base').style.width = width(manualMinutes);
  demo.querySelector('.tempo-fisso').style.width = width(fixedMinutes);

  function renderTime() {
    const corrections = input.valueAsNumber * correctionMinutes;
    const total = fixedMinutes + corrections;
    const saved = manualMinutes - total;
    count.value = input.value;
    assisted.textContent = total + ' min';
    extra.style.width = width(corrections);
    result.textContent = saved === 0 ? 'Stesso tempo con entrambi i metodi' :
      Math.abs(saved) + ' minuti' +
      (saved > 0 ? ' risparmiati' : ' in più con l’AI');
  }
  input.addEventListener('input', renderTime);
  demo.querySelector('#tempo-ripristina').addEventListener('click', () => {
    input.value = input.defaultValue;
    renderTime();
    input.focus();
  });
  renderTime();
  demo.hidden = false;
})();
