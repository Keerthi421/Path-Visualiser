const ROWS = 20, COLS = 40;
const START = { row: 10, col: 5 };
const END = { row: 10, col: 35 };
let grid = [];
let placementMode = false;
let isMouseDown = false;

function createGrid() {
  grid = [];
  const container = document.getElementById('grid-container');
  container.innerHTML = '';
  for (let r = 0; r < ROWS; r++) {
    const rowDiv = document.createElement('div');
    rowDiv.classList.add('row');
    let row = [];
    for (let c = 0; c < COLS; c++) {
      const cellDiv = document.createElement('div');
      cellDiv.classList.add('cell');
      cellDiv.id = `cell-${r}-${c}`;
      if (r === START.row && c === START.col) cellDiv.classList.add('start');
      if (r === END.row && c === END.col) cellDiv.classList.add('end');
      cellDiv.onmousedown = () => handleCellMouseDown(r, c);
      cellDiv.onmouseenter = () => isMouseDown && handleCellMouseDown(r, c);
      row.push({
        row: r,
        col: c,
        isStart: r === START.row && c === START.col,
        isEnd: r === END.row && c === END.col,
        isWall: false,
        prev: null,
      });
      rowDiv.appendChild(cellDiv);
    }
    grid.push(row);
    container.appendChild(rowDiv);
  }
}
document.body.onmousedown = () => { isMouseDown = true; };
document.body.onmouseup = () => { isMouseDown = false; };

function setPlacementMode() {
  placementMode = true;
}

function handleCellMouseDown(r, c) {
  if (!placementMode) return;
  const cell = grid[r][c];
  if (cell.isStart || cell.isEnd) return;
  cell.isWall = !cell.isWall;
  document.getElementById(`cell-${r}-${c}`).classList.toggle('wall', cell.isWall);
}

function clearVisualization() {
  for (let row of grid) {
    for (let n of row) {
      const cellDiv = document.getElementById(`cell-${n.row}-${n.col}`);
      cellDiv.classList.remove('visited', 'path');
    }
  }
}

function clearGrid() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      grid[r][c].isWall = false;
      grid[r][c].prev = null;
      document.getElementById(`cell-${r}-${c}`).className = 'cell';
      if (grid[r][c].isStart) document.getElementById(`cell-${r}-${c}`).classList.add('start');
      if (grid[r][c].isEnd) document.getElementById(`cell-${r}-${c}`).classList.add('end');
    }
  }
  placementMode = false;
}

function getNeighbors(node) {
  const dirs = [[0,1], [0,-1], [1,0], [-1,0]];
  const result = [];
  for (const [dr,dc] of dirs) {
    const nr = node.row + dr, nc = node.col + dc;
    if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
      if (!grid[nr][nc].isWall) result.push(grid[nr][nc]);
    }
  }
  return result;
}

function dijkstra(start, end) {
  for (let row of grid) for (let n of row) n.visited = false, n.dist = Infinity, n.prev = null;
  start.dist = 0;
  const pq = [start];
  const visitedOrder = [];
  while (pq.length) {
    pq.sort((a,b)=>a.dist-b.dist);
    const current = pq.shift();
    if (current.visited) continue;
    current.visited = true;
    visitedOrder.push(current);
    if (current === end) break;
    for (let nb of getNeighbors(current)) {
      if (!nb.visited && current.dist+1 < (nb.dist ?? Infinity)) {
        nb.dist = current.dist+1;
        nb.prev = current;
        pq.push(nb);
      }
    }
  }
  return visitedOrder;
}

function bfs(start, end) {
  for (let row of grid) for (let n of row) n.visited = false, n.prev = null;
  const queue = [start];
  start.visited = true;
  const visitedOrder = [];
  while (queue.length) {
    const current = queue.shift();
    visitedOrder.push(current);
    if (current === end) break;
    for (let nb of getNeighbors(current)) {
      if (!nb.visited) {
        nb.visited = true;
        nb.prev = current;
        queue.push(nb);
      }
    }
  }
  return visitedOrder;
}

function dfs(start, end) {
  for (let row of grid) for (let n of row) n.visited = false, n.prev = null;
  const stack = [start];
  const visitedOrder = [];
  start.visited = true;
  while (stack.length) {
    const current = stack.pop();
    visitedOrder.push(current);
    if (current === end) break;
    for (let nb of getNeighbors(current)) {
      if (!nb.visited) {
        nb.visited = true;
        nb.prev = current;
        stack.push(nb);
      }
    }
  }
  return visitedOrder;
}

function reconstructPath(endNode) {
  const path = [];
  let curr = endNode;
  while (curr) {
    path.unshift(curr);
    curr = curr.prev;
  }
  return path;
}

function runAlgorithm() {
  placementMode = false;
  clearVisualization();
  const algo = document.getElementById('algo-select').value;
  const start = grid[START.row][START.col];
  const end = grid[END.row][END.col];
  let visitedOrder = [];
  if (algo === 'dijkstra') visitedOrder = dijkstra(start, end);
  else if (algo === 'bfs') visitedOrder = bfs(start, end);
  else if (algo === 'dfs') visitedOrder = dfs(start, end);
  animate(visitedOrder, reconstructPath(end));
}

function animate(visitedOrder, path) {
  for (let i=0; i<visitedOrder.length; ++i) {
    setTimeout(()=>{
      const n = visitedOrder[i];
      if (!n.isStart && !n.isEnd) document.getElementById(`cell-${n.row}-${n.col}`).classList.add('visited');
      if (i === visitedOrder.length-1) {
        animatePath(path);
      }
    }, 15*i);
  }
}

function animatePath(path) {
  for (let i=0; i<path.length; ++i) {
    setTimeout(()=> {
      const n = path[i];
      if (!n.isStart && !n.isEnd) document.getElementById(`cell-${n.row}-${n.col}`).classList.add('path');
    }, 30*i);
  }
}

// Maze generation (Recursive Division)
function generateMaze() {
  clearGrid();
  function divide(r1, r2, c1, c2) {
    if (r2 - r1 < 2 || c2 - c1 < 2) return;
    const horizontal = r2-r1 > c2-c1;
    if (horizontal) {
      const row = randomInt(r1+1, r2-1);
      for (let c=c1; c<c2; c++) {
        if ((row === START.row && c === START.col) || (row === END.row && c === END.col)) continue;
        grid[row][c].isWall = true;
        document.getElementById(`cell-${row}-${c}`).classList.add('wall');
      }
      const gap = randomInt(c1, c2-1);
      grid[row][gap].isWall = false;
      document.getElementById(`cell-${row}-${gap}`).classList.remove('wall');
      divide(r1, row, c1, c2);
      divide(row+1, r2, c1, c2);
    } else {
      const col = randomInt(c1+1, c2-1);
      for (let r=r1; r<r2; r++) {
        if ((r === START.row && col === START.col) || (r === END.row && col === END.col)) continue;
        grid[r][col].isWall = true;
        document.getElementById(`cell-${r}-${col}`).classList.add('wall');
      }
      const gap = randomInt(r1, r2-1);
      grid[gap][col].isWall = false;
      document.getElementById(`cell-${gap}-${col}`).classList.remove('wall');
      divide(r1, r2, c1, col);
      divide(r1, r2, col+1, c2);
    }
  }
  divide(0, ROWS, 0, COLS);
}
function randomInt(a, b) { return Math.floor(Math.random()*(b-a+1))+a; }

window.onload = createGrid;
