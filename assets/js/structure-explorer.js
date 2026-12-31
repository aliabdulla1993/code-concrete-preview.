/* Interactive geometry only: no loads, analysis or engineering results. */
(() => {
   const root = document.getElementById('structure-explorer');
   const figure = root?.closest('figure');
   const svg = root?.querySelector('.structure-explorer__drawing');
   const fallback = root?.querySelector('.structure-explorer__fallback');
   const controls = figure?.querySelector('.structure-controls');
   if (!root || !svg || !fallback || !controls) return;

   const ns = 'http://www.w3.org/2000/svg';
   const points = [];
   const edges = [];
   for (let level = 0; level < 3; level++) {
      for (let depth = 0; depth < 2; depth++) {
         for (let bay = 0; bay < 3; bay++) points.push([bay - 1, level, depth * 2 - 1]);
      }
   }
   const node = (level, depth, bay) => level * 6 + depth * 3 + bay;
   const connect = (a, b, type) => edges.push({ a, b, type });
   for (let level = 0; level < 3; level++) {
      for (let depth = 0; depth < 2; depth++) {
         for (let bay = 0; bay < 2; bay++) connect(node(level, depth, bay), node(level, depth, bay + 1), 'frame');
      }
      for (let bay = 0; bay < 3; bay++) connect(node(level, 0, bay), node(level, 1, bay), 'frame');
      if (level < 2) {
         for (let depth = 0; depth < 2; depth++) {
            for (let bay = 0; bay < 3; bay++) connect(node(level, depth, bay), node(level + 1, depth, bay), 'frame');
            connect(node(level, depth, 0), node(level + 1, depth, 1), 'brace');
            connect(node(level + 1, depth, 1), node(level, depth, 2), 'brace');
         }
      }
   }
   const lines = edges.map(edge => {
      const line = document.createElementNS(ns, 'line');
      line.classList.add('structure-member', `structure-member--${edge.type}`);
      svg.append(line);
      return line;
   });
   const nodes = points.map(() => {
      const circle = document.createElementNS(ns, 'circle');
      circle.classList.add('structure-node');
      circle.setAttribute('r', '4');
      svg.append(circle);
      return circle;
   });
   let angle = .62;
   let pointer = null;
   const draw = () => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const projected = points.map(([x, y, z]) => {
         const horizontal = x * cos - z * sin;
         const depth = x * sin + z * cos;
         return [320 + horizontal * 118, 320 - y * 100 + depth * 43];
      });
      edges.forEach(({ a, b }, index) => {
         const line = lines[index];
         line.setAttribute('x1', projected[a][0]);
         line.setAttribute('y1', projected[a][1]);
         line.setAttribute('x2', projected[b][0]);
         line.setAttribute('y2', projected[b][1]);
      });
      nodes.forEach((circle, index) => {
         circle.setAttribute('cx', projected[index][0]);
         circle.setAttribute('cy', projected[index][1]);
      });
   };
   controls.addEventListener('click', event => {
      const rotate = event.target.closest('[data-rotate]');
      const mode = event.target.closest('[data-mode]');
      if (rotate) {
         angle += Number(rotate.dataset.rotate) * Math.PI / 6;
         draw();
      }
      if (mode) {
         svg.dataset.mode = mode.dataset.mode;
         controls.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed', String(button === mode)));
         figure.querySelector('#structure-status').textContent = `${mode.textContent.trim()} highlighted in the conceptual model.`;
      }
   });
   svg.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      pointer = { id: event.pointerId, x: event.clientX };
      svg.setPointerCapture(event.pointerId);
   });
   svg.addEventListener('pointermove', event => {
      if (!pointer || pointer.id !== event.pointerId) return;
      angle += (event.clientX - pointer.x) * .012;
      pointer.x = event.clientX;
      draw();
   });
   const finish = event => {
      if (pointer?.id === event.pointerId) pointer = null;
   };
   svg.addEventListener('pointerup', finish);
   svg.addEventListener('pointercancel', finish);
   svg.dataset.mode = 'all';
   draw();
   fallback.hidden = true;
   svg.removeAttribute('hidden');
   controls.hidden = false;
})();
