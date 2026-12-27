const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const rooms = [
  [
    "客厅",
    32,
    37,
    "北",
    "沙发背后有依托，坐下能看清入口",
    "高柜挡住主要通道",
    "从入户门走到阳台，检查是否需要侧身绕过家具。",
  ],
  [
    "主卧",
    74,
    34,
    "北",
    "床头靠实墙，避开门口直线",
    "镜面正对床铺，夜间容易受反光干扰",
    "关窗静听一分钟，再打开窗户比较路噪。",
  ],
  [
    "次卧",
    78,
    71,
    "东",
    "书桌侧面采光，座位有靠",
    "在床头上方堆放重物",
    "观察早晨是否有直射光，检查窗帘遮光与家具固定。",
  ],
  [
    "厨房",
    25,
    73,
    "西",
    "炉灶与水槽之间留备餐区",
    "开门与灶前操作空间冲突",
    "确认排烟去向，打开冰箱门，检查能否正常通行。",
  ],
  [
    "卫浴",
    52,
    74,
    "无外窗",
    "保持清爽干燥，干湿分区",
    "潮湿角落长期堆物",
    "观察天花板、硅胶接缝及柜底是否发霉，测试排风。",
  ],
  [
    "阳台",
    31,
    10,
    "北",
    "视线开阔，留出活动空间",
    "高大盆栽挤占通道",
    "看排水口是否畅通，检查栏杆和儿童攀爬风险。",
  ],
];
const [city, purpose, room, dir, priority] = all("select");
const dirs = [
  "北",
  "东北",
  "东",
  "东南",
  "南",
  "西南",
  "西",
  "西北",
  "无外窗",
  "待确认",
];
rooms.forEach(([name, x, y], i) => {
  room.add(new Option(name, name));
  for (const id of ["#pins", ".chips"]) {
    const b = document.createElement("button");
    b.textContent = name;
    b.style.left = x + "%";
    b.style.top = y + "%";
    b.onclick = () => (id == "#pins" ? selectRoom(i) : guide(i));
    $(id).append(b);
  }
});
dirs.forEach((d) => dir.add(new Option(d, d)));
let photo, reportData;
function selectRoom(i) {
  room.selectedIndex = i;
  dir.value = photo || $("#address").value.trim() ? "待确认" : rooms[i][3];
  $("#selected").textContent = room.value;
  all("#pins button").forEach((b, j) => b.classList.toggle("on", j === i));
  $("#report").hidden = true;
}
function guide(i) {
  all(".chips button").forEach((b, j) => b.classList.toggle("on", j === i));
  const [name, , , , a, b, c] = rooms[i];
  $("#tips").innerHTML =
    "<h2>" +
    name +
    '</h2><div class="two"><div><h3>宜</h3>' +
    a +
    "</div><div><h3>忌</h3>" +
    b +
    "</div></div><b>看房时试一试</b><p>" +
    c +
    "</p><button>诊断这个空间 →</button>";
  $("#tips button").onclick = () => {
    selectRoom(i);
    all("nav button")[0].click();
  };
}
selectRoom(0);
guide(0);
all("nav button").forEach(
  (b, i) =>
    (b.onclick = () => {
      all("section").forEach((s, j) => (s.hidden = i !== j));
      all("nav button").forEach((n, j) => n.classList.toggle("on", i === j));
      window.scrollTo(0, 0);
    }),
);
room.onchange = () => selectRoom(room.selectedIndex);
$("#form").onchange = () => {
  $("#report").hidden = true;
  $("#planName").textContent = photo
    ? "我的户型图"
    : area
      ? "两居室示例 · 非实际户型"
      : city.value + " · 两居室示例";
};
$("#upload").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 12e6)
    return alert("请选择小于 12 MB 的 PNG、JPG 或 WebP 图片");
  const url = URL.createObjectURL(file),
    img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    return alert("无法读取图片");
  }
  if (photo) URL.revokeObjectURL(photo);
  photo = url;
  $("#plan").src = url;
  $("#plan").alt = "本地户型图";
  $("#pins").hidden = $("#compass").hidden = true;
  $("#planName").textContent = "我的户型图";
  $("#hint").textContent = "请在住宅信息中选择空间和朝向";
  selectRoom(0);
};
$("#reset").onclick = () => {
  if (photo) URL.revokeObjectURL(photo);
  location.reload();
};
const address = $("#address");
let area;
function resolveArea() {
  const value = address.value.normalize("NFKC").trim().toUpperCase();
  const match = value.match(
    /(?:^|[\s,，])(\d{4})(?:[\s,，]+(?:AUSTRALIA|AU|澳大利亚|澳洲))?[\s,，]*$/,
  );
  const state = value.match(
    /\b(NSW|ACT|QLD|VIC|SA|WA|TAS|NT)\b(?=[\s,，]+\d{4})/,
  )?.[1];
  const records =
    match && typeof postcodeRows !== "undefined"
      ? postcodeRows.filter(
          (row) =>
            row.startsWith(match[1]) &&
            (!state || row.match(/[A-Z]+/)[0] === state),
        )
      : [];
  area = null;
  let error = "";
  if (value && !match) error = "请在住址末尾加四位澳洲邮编，或清空后选择城市。";
  else if (value && !records.length)
    error = "邮编未收录或与州缩写不符，请核对后再试。";
  else if (records.length > 1)
    error = "邮编跨州，请在邮编前加州缩写，例如 ACT 2620。";
  else if (records.length === 1) {
    const m = records[0].match(/^(\d{4})([A-Z]+)([\d.]+)$/);
    const lat = Number(m[3]);
    area = {
      name: m[2] + " " + m[1],
      lat,
      winter: Math.round(90 - lat - 23.44),
      summer: Math.round(90 - Math.abs(lat - 23.44)),
    };
  }
  address.setCustomValidity(error);
  city.disabled = !!value;
  $("#areaInfo").textContent =
    error ||
    (area
      ? area.name +
        " · 约南纬 " +
        area.lat.toFixed(1) +
        "°。按邮编估算，不核验门牌。请确认实际窗向。"
      : "只需四位邮编。地址仅在本页解析，不保存门牌或街道。");
  $("#areaInfo").style.color = error ? "#a34524" : "";
  $("#report").hidden = true;
  $("#planName").textContent = photo
    ? "我的户型图"
    : area
      ? "两居室示例 · 非实际户型"
      : city.value + " · 两居室示例";
}
address.oninput = () => {
  if (address.value.trim()) dir.value = "待确认";
  resolveArea();
};
resolveArea();
function reading() {
  const d = dir.value;
  const light =
    d === "待确认"
      ? "先用地图或现场指南针确认窗外方向，不按图纸上方猜北。"
      : d === "无外窗"
        ? "检查机械通风、照明和湿气，不能依靠朝向判断。"
        : (d.includes("东")
            ? "清晨可能有直射光，早上复看遮光情况。"
            : d.includes("西")
              ? "下午可能有西晒，晴天傍晚检查热感和外遮阳。"
              : "") +
          (d.includes("北")
            ? "澳洲多数城市北向窗有机会获得冬季日照，检查楼间距和屋檐遮挡。"
            : d.includes("南")
              ? "南向窗在澳洲南部通常少冬日直射，留意阴冷和潮气。"
              : "");
  const climate = area
    ? "\n冬至太阳正午高度约 " +
      area.winter +
      "°，夏至约 " +
      area.summer +
      "°。" +
      (area.lat < 23.44
        ? "当地位于热带，夏至正午太阳在南侧，南北两侧都要查遮阳。"
        : "冬至正午太阳位于北侧，检查北侧邻楼和树木的遮挡。") +
      (d === "无外窗"
        ? "该空间无外窗，以上角度仅作室外参考。"
        : "太阳高度不能直接推断室内日照时长。")
    : ["达尔文", "布里斯班"].includes(city.value)
      ? "炎热季重点核实遮阳和空气流通，留意潮湿；热带地区太阳方向随季节变化。"
      : "冬夏分别观察有效日照，不凭朝向判断全年温度。";
  const task = [
    "在常用座位关灯阅读，检查眩光和阴影。",
    "在夜间或交通高峰复看，检查隔音。",
    "模拟搬入大件家具，量门宽和拐角。",
    "从走道和邻楼角度看窗内是否暴露。",
  ][priority.selectedIndex];
  const action = [
    "先试可移动的布置，固定改动前与房东确认。",
    "把疑点交给独立验房人员，签约前复核。",
    "先调整一处布置，记录一周使用感受。",
  ][purpose.selectedIndex];
  const r = rooms[room.selectedIndex];
  return {
    title: [area?.name || city.value, purpose.value, room.value, d].join(" · "),
    focus: priority.value,
    light: light + climate,
    layout: "宜" + r[4] + "。避免" + r[5] + "。",
    task: r[6] + task + action,
  };
}
function lines(r) {
  return [
    r.title,
    r.focus,
    "环境观察｜" + r.light,
    "传统布局参考｜" + r.layout,
    "实地核对｜" + r.task,
  ].join("\n\n");
}
function saved() {
  try {
    return JSON.parse(localStorage.getItem("qi-v1") || "[]");
  } catch {
    return [];
  }
}
$("#form").onsubmit = (e) => {
  e.preventDefault();
  resolveArea();
  if (!address.reportValidity()) return;
  const r = (reportData = reading()),
    box = $("#report");
  box.hidden = false;
  box.innerHTML =
    '<label class="kicker">住宅诊断 · 基于手动信息的规则分析</label><h2>' +
    r.title +
    '</h2><div class="two"><div><h3>环境观察</h3>' +
    r.light +
    "</div><div><h3>传统布局参考</h3>" +
    r.layout +
    "</div></div><b>实地核对 · " +
    r.focus +
    "</b><p>" +
    r.task +
    '</p><button id="bookmark">收藏到本机</button> <button id="print">打印 / PDF</button><hr><h3>追问本地 AI</h3><form id="ask"><input required maxlength="450" aria-label="追问" placeholder="例如，租房不能打孔，怎样改善西晒？"><button class="primary">提问 ↑</button></form><p id="answer" role="status"></p>';
  $("#bookmark").onclick = (e) => {
    try {
      localStorage.setItem(
        "qi-v1",
        JSON.stringify([...new Set([lines(r), ...saved()])].slice(0, 20)),
      );
      e.target.textContent = "已收藏 ✓";
    } catch {
      alert("浏览器未允许本地存储");
    }
  };
  $("#print").onclick = () => print();
  $("#ask").onsubmit = async (e) => {
    e.preventDefault();
    const out = $("#answer"),
      btn = $("#ask button");
    btn.disabled = true;
    out.textContent = "本地模型思考中…";
    try {
      const res = await fetch("/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report: lines(r), q: $("#ask input").value }),
      });
      if (!res.ok) throw Error();
      out.textContent = (await res.json()).answer;
    } catch {
      out.textContent =
        "本地 AI 暂不可用。请检查应用服务和 Ollama 模型。未转发至云端。";
    } finally {
      btn.disabled = false;
    }
  };
  if (
    !["localhost", "127.0.0.1"].includes(location.hostname) ||
    location.pathname !== "/"
  ) {
    $("#ask").remove();
    $("#answer").remove();
    const title = box.querySelector("hr + h3");
    const checks = [
      r.task.split("。")[0],
      "复核窗户方向与周边遮挡",
      "记录需要再次确认的房屋问题",
    ];
    checks.forEach((text) => {
      const row = document.createElement("label");
      row.className = "check";
      const check = document.createElement("input");
      check.type = "checkbox";
      check.onchange = updateProgress;
      row.append(check, text);
      box.append(row);
    });
    function updateProgress() {
      title.textContent =
        "看房清单　" +
        box.querySelectorAll("input:checked").length +
        " / " +
        checks.length;
    }
    updateProgress();
  }
  box.scrollIntoView({ behavior: "smooth" });
};
$("#save").onclick = () => {
  const box = $("#saved");
  box.replaceChildren();
  if (!saved().length)
    box.textContent = "暂无收藏。生成住宅诊断后即可保存到本机。";
  saved().forEach((t) => {
    const p = document.createElement("p");
    p.style.whiteSpace = "pre-line";
    p.textContent = t;
    box.append(p);
    const b = document.createElement("button");
    b.textContent = "移除此报告";
    b.onclick = () => {
      localStorage.setItem(
        "qi-v1",
        JSON.stringify(saved().filter((x) => x !== t)),
      );
      p.remove();
      b.remove();
    };
    box.append(b);
  });
  $("dialog").showModal();
};
$("#close").onclick = () => $("dialog").close();
const date = $("#date");
date.value = new Date().toLocaleDateString("sv-SE");
date.onchange = () => {
  if (!date.value) {
    $("#daily").textContent = "请选择日期";
    return;
  }
  const i = (((date.valueAsNumber / 86400000) % 6) + 6) % 6,
    r = rooms[i];
  $("#daily").innerHTML =
    '<label class="kicker">' +
    date.value +
    " · 每日灵感</label><h2>" +
    [
      "聚 · 留出相聚的空间",
      "静 · 安顿睡眠",
      "专 · 减少分心",
      "和 · 整理烟火气",
      "净 · 除湿通风",
      "舒 · 迎光而居",
    ][i] +
    "</h2><p>今日关注　" +
    r[0] +
    '</p><div class="two"><div>宜　' +
    r[4] +
    "</div><div>忌　" +
    r[5] +
    "</div></div><p>" +
    r[6] +
    "</p><small>按日期轮换的生活提示，未使用命盘或黄历推算。</small>";
};
date.onchange();
