// Simulate one fixed minute locally. The expected results stay visible without JS.
(() => {
    const controls = document.querySelector('#exercise fieldset');
    const rows = document.querySelectorAll('#exercise tbody tr');
    const diagnosis = document.querySelector('#diagnosis');
    const reasons = {
        route: diagnosis.textContent,
        user: 'Request 5 fails. Anna has used her allowance for /report, but her first request to /profilo should still go through.',
        pair: 'All five results match. Bruno and Anna have separate counters, and Anna starts fresh on /profilo.'
    };

    function simulate() {
        const mode = controls.querySelector('input:checked').value;
        const counts = new Map();
        rows.forEach(row => {
            const [, user, route, expected, actual] = row.cells;
            const key = mode === 'pair' ? user.textContent + route.textContent : (mode === 'user' ? user : route).textContent;
            const count = (counts.get(key) || 0) + 1;
            counts.set(key, count);
            actual.textContent = count > 2 ? '429' : '200';
            row.classList.toggle('mismatch', actual.textContent !== expected.textContent);
        });
        diagnosis.textContent = reasons[mode];
    }
    controls.addEventListener('change', simulate);
    window.addEventListener('pageshow', simulate);
    controls.hidden = false;
    simulate();

    const copy = document.querySelector('#prompt button');
    const prompt = document.querySelector('#instructions');
    const feedback = document.querySelector('#prompt [role="status"]');
    copy.hidden = false;
    copy.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(prompt.textContent);
            feedback.textContent = 'Prompt copied.';
        } catch {
            window.getSelection()?.selectAllChildren(prompt);
            feedback.textContent = 'Use your device’s Copy command to copy the prompt.';
        }
    });
})();
