/**
 * 算法说明卡片：标题 + 简介 + 复杂度表格。
 * 用 DOM API 构建，避免 innerHTML。
 */
export function renderAlgorithmInfo(target, meta, rows) {
  if (!target) return;
  target.textContent = '';

  const heading = document.createElement('h2');
  heading.textContent = meta.name;
  target.appendChild(heading);

  const en = document.createElement('p');
  en.className = 'en';
  en.textContent = meta.en;
  target.appendChild(en);

  const desc = document.createElement('p');
  desc.textContent = meta.description;
  target.appendChild(desc);

  const table = document.createElement('table');
  const tbody = document.createElement('tbody');
  for (const [label, value] of rows) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.textContent = label;
    const td = document.createElement('td');
    td.textContent = value;
    tr.append(th, td);
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  target.appendChild(table);
}
