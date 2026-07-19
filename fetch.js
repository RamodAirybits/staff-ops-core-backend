fetch('http://localhost:3500/api/leaves/allocations')
  .then(r => r.text())
  .then(t => console.log(t))
  .catch(e => console.error(e));
