"use strict";

function drawBackground() {
  drawWorldBackground();
}

function drawHeader() {
  ctx.fillStyle = "#fff4c5";
  text("弹药防线", 18, 24, 18, "#fff4c5", "left");
  text(`第 ${currentStageNumber()} 关 · ${currentStageWave()}/${WAVES_PER_STAGE} 波`,
    18, 52, 12, "#9ac4a2", "left", 800);

  drawCoin(168, 38, 12);
  fillRound(181, 20, 78, 36, 18, "#fff4c5");
  strokeRound(181, 20, 78, 36, 18, "#17231c", 2);
  text(String(state.coins), 220, 38, 17, "#17231c");

  text(`城墙 ${state.wallHealth}/${WALL_MAX_HP}`, 275, 61, 8,
    state.wallHealth > 0 ? "#9ac4a2" : "#ff8874");
  text("基地", 315, 61, 8, "#9ac4a2");
  for (let i = 0; i < HOME_MAX_HP; i++) {
    drawHeart(340 + i * 11, 61, 4.4, i < state.lives ? "#ee5a48" : "#4d5b52");
  }
}

function drawCoin(x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#ffc43d";
  ctx.strokeStyle = "#9a5a1b";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 6;
    const radius = i % 2 ? r * 0.9 : r;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#d68521";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-3, -5);
  ctx.lineTo(3, -1);
  ctx.lineTo(-2, 5);
  ctx.stroke();
  ctx.restore();
}

function drawHeart(x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.85);
  ctx.bezierCurveTo(-size * 1.4, 0, -size, -size, 0, -size * 0.2);
  ctx.bezierCurveTo(size, -size, size * 1.4, 0, 0, size * 0.85);
  ctx.fill();
  ctx.restore();
}

function drawBelt() {
  if (state.beltEvent === "jam") {
    ctx.fillStyle = "rgba(168,70,59,0.2)";
    ctx.fillRect(BELT.x, BELT.y, BELT.w, BELT.h);
  }
}

function drawBeltStatus() {
  fillRound(BELT.x + 31, BELT.y + 9, 86, 24, 12, "rgba(23,35,28,0.76)");
  text(`弹药线 LV.${state.productionLevel}`, BELT.x + BELT.w / 2, BELT.y + 21, 11, "#fff4c5");
  const priorityLabels = { balanced: "均衡", bullet: "子弹优先", shell: "炮弹优先" };
  const repairWorker = activeBeltRepairWorker();
  const beltLabel = repairWorker?.state === "repairingBelt"
    ? `维修 ${Math.max(0, repairWorker.wait).toFixed(1)}s`
    : repairWorker ? "工人赶来" : "调度维修";
  fillRound(BELT.x + 25, BELT.y + 39, 98, 22, 11,
    state.beltEvent === "jam" ? "#a8463b" : "rgba(255,244,197,0.9)");
  text(state.beltEvent === "jam" ? beltLabel : priorityLabels[state.priority],
    BELT.x + BELT.w / 2, BELT.y + 50, 10,
    state.beltEvent === "jam" ? "#fff4c5" : "#17231c");

  if (state.beltEvent && state.beltEvent !== "jam") {
    const labels = { overload: "超载生产", supply: "补给爆发", rare: "稀有补给" };
    text(labels[state.beltEvent], BELT.x + BELT.w / 2, BELT.y + 74, 10, "#fff4c5");
  }
}

function drawRoad() {
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(238,90,72,${state.flash * 0.08})`;
    ctx.fillRect(ROAD.x, ROAD.y, ROAD.w, ROAD.h);
  }
}

function drawDefenseRows() {
  fillRound(237, 82, 82, 18, 9, "rgba(23,35,28,0.84)");
  text(`炮弹 ${totalAmmo("shell")}/${state.cannonCount * state.cannonMagCapacity}`, 278, 91, 9,
    totalAmmo("shell") > 0 ? "#d8a3ff" : "#ff8874");
  fillRound(324, 82, 82, 18, 9, "rgba(23,35,28,0.84)");
  text(`子弹 ${totalAmmo("bullet")}/${state.gunnerCount * state.gunnerMagCapacity}`, 365, 91, 9,
    totalAmmo("bullet") > 0 ? "#ffc43d" : "#ff8874");
}

function drawAmmo(ammo) {
  const meta = ammoMeta[ammo.kind];
  const depth = beltDepthScale(ammo.y);
  const wobble = Math.sin(ammo.pulse) * 0.025;

  ctx.save();
  ctx.translate(ammo.x, ammo.y + 1);
  ctx.scale(depth, depth);
  ctx.fillStyle = "rgba(13,22,17,0.3)";
  ctx.beginPath();
  ctx.ellipse(2, 0, meta.family === "shell" ? 10 : 12, meta.family === "shell" ? 3.5 : 3, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(ammo.x, ammo.y);
  ctx.scale(depth, depth * 0.86);
  ctx.translate(0, -ammo.r);
  ctx.rotate(ammo.spin + wobble);
  if (meta.family === "shell") {
    ctx.fillStyle = meta.color;
    ctx.strokeStyle = "#382345";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -ammo.r * 1.25);
    ctx.quadraticCurveTo(ammo.r * 0.9, -ammo.r * 0.55, ammo.r * 0.7, ammo.r);
    ctx.lineTo(-ammo.r * 0.7, ammo.r);
    ctx.quadraticCurveTo(-ammo.r * 0.9, -ammo.r * 0.55, 0, -ammo.r * 1.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffc43d";
    ctx.fillRect(-ammo.r * 0.72, ammo.r * 0.25, ammo.r * 1.44, ammo.r * 0.42);
    ctx.fillStyle = "#e0a7ff";
    ctx.fillRect(-2, -ammo.r * 0.8, 4, ammo.r);
  } else {
    ctx.fillStyle = meta.color;
    ctx.strokeStyle = "#8d531a";
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      roundedRect(i * 6 - 2.5, -ammo.r, 5, ammo.r * 2, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff19a";
      ctx.fillRect(i * 6 - 1.2, -ammo.r + 2, 1.8, ammo.r);
      ctx.fillStyle = meta.color;
    }
  }
  ctx.restore();
}

function drawDepot() {
  ctx.save();
  ctx.translate(DEPOT.x, DEPOT.y);
  fillRound(-31, -22, 62, 20, 10, "rgba(23,35,28,0.82)");
  text(String(stockTotal("bullet")), -14, -12, 11, "#ffc43d");
  text(String(stockTotal("shell")), 15, -12, 11, "#d8a3ff");
  ctx.restore();
}

function drawWorker(worker) {
  const walking = worker.state === "delivering" ||
    worker.state === "toRepair" ||
    worker.state === "toBeltRepair" ||
    worker.state === "returning";
  const bob = walking ? Math.sin(worker.step) * 2 : 0;
  ctx.save();
  ctx.translate(worker.x, worker.y + bob);
  const facingLeft = worker.state === "returning" || worker.state === "toBeltRepair";
  ctx.scale(facingLeft ? -1 : 1, 1);

  ctx.fillStyle = "rgba(23,35,28,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 13, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#17231c";
  ctx.lineWidth = 2.2;
  const roleColors = { porter: "#344f69", loader: "#85563c", dispatcher: "#3e7568", mechanic: "#756238" };
  const roleMarks = { porter: "速", loader: "装", dispatcher: "调", mechanic: "修" };
  ctx.fillStyle = roleColors[worker.role] || "#344f69";
  roundedRect(-8, -3, 16, 18, 5);
  ctx.fill();
  ctx.stroke();
  text(roleMarks[worker.role] || "", 0, 5, 6, "#fff4c5");
  ctx.fillStyle = "#ffd09b";
  ctx.beginPath();
  ctx.arc(0, -11, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4c633d";
  ctx.beginPath();
  ctx.arc(0, -14, 8, Math.PI, Math.PI * 2);
  ctx.lineTo(8, -12);
  ctx.lineTo(-8, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-5, 13);
  ctx.lineTo(-7 + (walking ? Math.sin(worker.step) * 3 : 0), 20);
  ctx.moveTo(5, 13);
  ctx.lineTo(7 - (walking ? Math.sin(worker.step) * 3 : 0), 20);
  ctx.stroke();

  if (worker.carrying && ammoMeta[worker.carrying].family === "bullet") {
    ctx.fillStyle = ammoMeta[worker.carrying].color;
    ctx.strokeStyle = "#8d531a";
    for (let i = 0; i < 3; i++) {
      fillRound(7 + i * 4, -7 - i, 5, 15, 2, ammoMeta[worker.carrying].color);
      strokeRound(7 + i * 4, -7 - i, 5, 15, 2, "#8d531a", 1.5);
    }
  } else if (worker.carrying) {
    ctx.fillStyle = ammoMeta[worker.carrying].color;
    ctx.beginPath();
    ctx.moveTo(14, -10);
    ctx.lineTo(20, -4);
    ctx.lineTo(17, 8);
    ctx.lineTo(9, 8);
    ctx.lineTo(8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffc43d";
    ctx.fillRect(9, 2, 9, 3);
  } else if (worker.state === "toRepair" || worker.state === "repairing" ||
      worker.state === "toBeltRepair" || worker.state === "repairingBelt") {
    ctx.save();
    ctx.translate(13, -2);
    const repairing = worker.state === "repairing" || worker.state === "repairingBelt";
    ctx.rotate(repairing ? Math.sin(worker.step) * 0.45 - 0.3 : -0.55);
    ctx.strokeStyle = "#17231c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, -7);
    ctx.stroke();
    ctx.fillStyle = "#a9b0a5";
    ctx.fillRect(-6, -10, 12, 5);
    ctx.restore();
  }
  ctx.restore();
}

function drawRepairProgress() {
  for (const worker of state.workers) {
    if (worker.state === "repairingBelt") {
      const duration = worker.repairDuration || beltRepairDuration();
      const remaining = clamp(worker.wait, 0, duration);
      const progress = 1 - remaining / duration;
      const y = BELT_REPAIR_POINT.y - 46;
      fillRound(BELT_REPAIR_POINT.x - 31, y, 62, 17, 5, "rgba(23,35,28,0.9)");
      text(`修产线 ${remaining.toFixed(1)}s`, BELT_REPAIR_POINT.x, y + 7, 8, "#fff4c5");
      fillRound(BELT_REPAIR_POINT.x - 28, y + 13, 56, 3, 1.5, "#3b4b42");
      fillRound(BELT_REPAIR_POINT.x - 28, y + 13, 56 * progress, 3, 1.5, "#65d18a");
      continue;
    }
    if (worker.state !== "repairing" || !worker.targetDefense) continue;
    const position = defensePosition(worker.targetDefense);
    const remaining = clamp(worker.wait, 0, DEFENSE_REPAIR_DURATION);
    const progress = 1 - remaining / DEFENSE_REPAIR_DURATION;
    const y = position.y - 62;
    fillRound(position.x - 28, y, 56, 17, 5, "rgba(23,35,28,0.9)");
    text(`${worker.targetDefense.kind === "wall" ? "修墙" : "维修"} ${remaining.toFixed(1)}s`,
      position.x, y + 7, 8, "#fff4c5");
    fillRound(position.x - 25, y + 13, 50, 3, 1.5, "#3b4b42");
    fillRound(position.x - 25, y + 13, 50 * progress, 3, 1.5, "#65d18a");
  }
}

function drawEnemy(enemy) {
  const depth = roadDepthScale(enemy.y);
  const bob = Math.abs(Math.sin(enemy.phase)) * -1.5 * depth;
  const s = enemy.scale * depth;

  ctx.save();
  ctx.translate(enemy.x, enemy.y + 1);
  ctx.scale(s, s);
  ctx.fillStyle = "rgba(13,22,17,0.16)";
  ctx.beginPath();
  ctx.ellipse(4, 2, 19, 6.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(13,22,17,0.34)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(enemy.x, enemy.y + bob);
  ctx.scale(s, s);
  ctx.translate(0, -19);

  const bodyColor = enemy.hit > 0 ? "#fff4c5"
    : enemy.type === "boss" ? "#a34d59"
    : enemy.type === "tank" ? "#5e6b58"
    : enemy.type === "runner" ? "#3a9f91"
    : enemy.type === "saboteur" ? "#b67b42"
    : "#5ab6ad";
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = "#17231c";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -5, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = enemy.type === "boss" ? "#4a2430" : "#5a2f30";
  ctx.beginPath();
  ctx.moveTo(-15, -10);
  ctx.lineTo(-10, -19);
  ctx.lineTo(-3, -14);
  ctx.lineTo(4, -20);
  ctx.lineTo(14, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#15221b";
  ctx.beginPath();
  ctx.arc(-5, -5, 2, 0, Math.PI * 2);
  ctx.arc(5, -5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#17231c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, 10);
  ctx.lineTo(-10, 19);
  ctx.moveTo(8, 10);
  ctx.lineTo(10, 19);
  ctx.moveTo(-11, 2);
  ctx.lineTo(-18, 8);
  ctx.moveTo(11, 2);
  ctx.lineTo(18, 8);
  ctx.stroke();

  if (enemy.type === "tank" || enemy.type === "boss") {
    ctx.fillStyle = "#87917b";
    ctx.fillRect(-16, 0, 32, 9);
    ctx.strokeRect(-16, 0, 32, 9);
  }

  if (enemy.type === "saboteur") {
    ctx.fillStyle = "#ffc43d";
    ctx.beginPath();
    ctx.moveTo(-5, 1);
    ctx.lineTo(1, -8);
    ctx.lineTo(4, -2);
    ctx.lineTo(9, -9);
    ctx.lineTo(5, 4);
    ctx.closePath();
    ctx.fill();
  }

  if (enemy.slow > 0) {
    ctx.strokeStyle = "#66d9ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -5, 20, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (enemy.burn > 0) {
    ctx.fillStyle = "#ff7048";
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(5, -20);
    ctx.lineTo(0, -16);
    ctx.lineTo(-5, -20);
    ctx.closePath();
    ctx.fill();
  }

  if (enemy.movement === "attacking" ||
      enemy.movement === "attackingDefense" ||
      enemy.movement === "attackingHome") {
    ctx.save();
    ctx.translate(14, 0);
    ctx.rotate(-0.8 + Math.sin(enemy.phase * 1.6) * 0.38);
    ctx.strokeStyle = "#17231c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -13);
    ctx.stroke();
    ctx.fillStyle = "#aeb5aa";
    ctx.beginPath();
    ctx.moveTo(-7, -15);
    ctx.lineTo(8, -15);
    ctx.lineTo(5, -9);
    ctx.lineTo(-5, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  if (enemy.attackFlash > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(enemy.attackFlash / 0.24, 0, 1);
    ctx.strokeStyle = "#ffc43d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(enemy.x - 14, enemy.y + 8);
    ctx.lineTo(enemy.x + 8, enemy.y + 25);
    ctx.moveTo(enemy.x - 5, enemy.y + 4);
    ctx.lineTo(enemy.x + 15, enemy.y + 19);
    ctx.stroke();
    ctx.restore();
  }

  const barW = Math.max(24, 34 * s);
  const barY = enemy.y - 48 * s;
  const hpRatio = clamp(enemy.hp / enemy.maxHp, 0, 1);
  fillRound(enemy.x - barW / 2, barY, barW, 4, 2, "#29352f");
  fillRound(enemy.x - barW / 2, barY, barW * hpRatio, 4, 2,
    hpRatio < 0.3 ? "#ee5a48" : "#73d68d");
  if (enemy.maxShield > 0 && enemy.shield > 0) {
    const shieldRatio = enemy.shield / enemy.maxShield;
    fillRound(enemy.x - barW / 2, barY - 6, barW, 3, 1.5, "#274657");
    fillRound(enemy.x - barW / 2, barY - 6, barW * shieldRatio, 3, 1.5, "#66d9ff");
  }
}

function drawGunnerMagazine(index) {
  const loadedTypes = gunnerAmmoTypes(index);
  const capacity = state.gunnerMagCapacity;
  const gap = capacity <= 5 ? 7 : 5;
  const width = capacity <= 5 ? 5 : 4;
  const startX = -((capacity - 1) * gap + width) / 2;
  for (let slot = 0; slot < capacity; slot++) {
    fillRound(startX + slot * gap, 19, width, 5, 1.5,
      loadedTypes[slot] ? ammoMeta[loadedTypes[slot]].color : "rgba(23,35,28,0.55)");
    strokeRound(startX + slot * gap, 19, width, 5, 1.5, "#17231c", 0.8);
  }
}

function drawDefenseDurability(position, health, yOffset) {
  const barWidth = 38;
  fillRound(position.x - barWidth / 2, position.y + yOffset, barWidth, 4, 2, "rgba(23,35,28,0.74)");
  fillRound(
    position.x - barWidth / 2,
    position.y + yOffset,
    barWidth * clamp(health / DEFENSE_MAX_HP, 0, 1),
    4,
    2,
    health <= 1 ? "#ee5a48" : "#65d18a"
  );
}

function drawFocusedDefense() {
  const target = state.focusDefenseTarget;
  if (!target || state.wallHealth > 0 || defenseHealth(target) <= 0) return;
  const targetKey = defenseTargetKey(target);
  const activelyTargeted = state.enemies.some(enemy =>
    (enemy.movement === "approachingDefense" || enemy.movement === "attackingDefense") &&
    enemy.attackTarget &&
    defenseTargetKey(enemy.attackTarget) === targetKey
  );
  if (!activelyTargeted) return;
  const position = defensePosition(target);
  const pulse = 0.5 + Math.sin(state.time * 8) * 0.15;
  ctx.save();
  ctx.strokeStyle = `rgba(255,196,61,${pulse})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.ellipse(
    position.x,
    position.y + 4,
    target.kind === "cannon" ? 38 : 33,
    target.kind === "cannon" ? 31 : 27,
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();
  ctx.setLineDash([]);
  fillRound(position.x - 28, position.y - 62, 56, 17, 5, "rgba(91,45,42,0.92)");
  text("正在拆除", position.x, position.y - 53.5, 8, "#fff4c5");
  ctx.restore();
}

function drawBrokenDefense(position, label, yOffset) {
  ctx.save();
  ctx.translate(position.x, position.y);
  ctx.fillStyle = "rgba(23,35,28,0.36)";
  ctx.beginPath();
  ctx.ellipse(0, 18, 29, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#282e2a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-13, 10);
  ctx.lineTo(12, -11);
  ctx.moveTo(-11, -9);
  ctx.lineTo(14, 9);
  ctx.stroke();
  ctx.fillStyle = "rgba(40,46,42,0.7)";
  ctx.beginPath();
  ctx.arc(-9, -12, 5, 0, Math.PI * 2);
  ctx.arc(8, -16, 4, 0, Math.PI * 2);
  ctx.fill();
  fillRound(-24, 24, 48, 13, 6, "rgba(91,45,42,0.9)");
  text(`${label} · 待维修`, 0, 30.5, 7, "#ffb09d");
  ctx.restore();
  drawDefenseDurability(position, 0, yOffset);
}

function drawGun(position, index) {
  const health = state.gunnerHealth[index] || 0;
  if (health <= 0) {
    drawBrokenDefense(position, `枪${index + 1}`, 41);
    return;
  }
  const recoil = state.gunTimers[index] > gunCooldown() - 0.04 ? 3 : 0;
  ctx.save();
  ctx.translate(position.x, position.y);
  ctx.fillStyle = "rgba(23,35,28,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 20, 29, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#334c3b";
  ctx.strokeStyle = "#17231c";
  ctx.lineWidth = 3;
  roundedRect(-18, 2, 36, 20, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffd09b";
  ctx.beginPath();
  ctx.arc(-2, -9, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4c633d";
  ctx.beginPath();
  ctx.arc(-2, -12, 10, Math.PI, Math.PI * 2);
  ctx.lineTo(8, -10);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(0, recoil);
  ctx.strokeStyle = "#1b2722";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(4, -4);
  ctx.lineTo(7, -31);
  ctx.stroke();
  ctx.strokeStyle = "#718477";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, -5);
  ctx.lineTo(7, -31);
  ctx.stroke();
  ctx.restore();
  drawGunnerMagazine(index);
  fillRound(-20, 24, 40, 13, 6, "rgba(23,35,28,0.82)");
  text(`${index + 1} · 强${state.gunnerLevel}`, 0, 30.5, 7, "#fff4c5");
  ctx.restore();
  drawDefenseDurability(position, health, 41);
}

function drawCannon(position, index, type = "cannon") {
  const health = state.cannonHealth[index] || 0;
  if (health <= 0) {
    drawBrokenDefense(position, `炮${index + 1}`, 47);
    return;
  }
  const timer = type === "mortar" ? state.weaponTimers.mortar : state.cannonTimers[index];
  const cooldown = type === "mortar" ? mortarCooldown() : cannonCooldown();
  const recoil = timer > cooldown - 0.12 ? 5 : 0;
  ctx.save();
  ctx.translate(position.x, position.y);
  ctx.fillStyle = "rgba(23,35,28,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 22, 37, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#335a6a";
  ctx.strokeStyle = "#17231c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 10, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = type === "mortar" ? "#7560a8" : "#5aa7ff";
  ctx.fillRect(-14, -3, 28, 22);
  ctx.strokeRect(-14, -3, 28, 22);
  ctx.save();
  ctx.translate(0, recoil);
  if (type === "mortar") {
    ctx.rotate(-0.28);
    fillRound(-10, -32, 20, 35, 6, "#8c75ba");
    strokeRound(-10, -32, 20, 35, 6, "#17231c", 3);
  } else {
    fillRound(-8, -38, 16, 39, 5, "#6bb3d8");
    strokeRound(-8, -38, 16, 39, 5, "#17231c", 3);
  }
  ctx.fillStyle = "#17231c";
  ctx.fillRect(-10, -42, 20, 8);
  ctx.restore();
  text(type === "mortar" ? "M" : String(index + 1), 0, 9, 11, "#fff4c5");
  const loadedTypes = cannonAmmoTypes(index);
  const capacity = state.cannonMagCapacity;
  const gap = capacity <= 2 ? 13 : 10;
  const width = capacity <= 2 ? 9 : 7;
  const startX = -((capacity - 1) * gap + width) / 2;
  for (let slot = 0; slot < capacity; slot++) {
    fillRound(startX + slot * gap, 21, width, 6, 2,
      loadedTypes[slot] ? ammoMeta[loadedTypes[slot]].color : "rgba(23,35,28,0.55)");
    strokeRound(startX + slot * gap, 21, width, 6, 2, "#17231c", 1);
  }
  fillRound(-22, 30, 44, 13, 6, "rgba(23,35,28,0.82)");
  text(`${index + 1} · 强${state.cannonLevel}`, 0, 36.5, 7, "#fff4c5");
  ctx.restore();
  drawDefenseDurability(position, health, 47);
}

function drawExtraWeapons() {
  const machineIndex = state.specialSlots.machine;
  if (state.unlocks.machine && Number.isInteger(machineIndex)) {
    const position = GUN_SLOTS[machineIndex];
    if (!gunnerOperational(machineIndex)) {
      drawBrokenDefense(position, `枪${machineIndex + 1}`, 41);
    } else {
      ctx.save();
      ctx.translate(position.x, position.y);
      fillRound(-13, 2, 26, 16, 5, "#485c4c");
      strokeRound(-13, 2, 26, 16, 5, "#17231c", 2.5);
      ctx.strokeStyle = "#17231c";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(2, -25);
      ctx.stroke();
      text("MG", 0, 10, 7, "#fff4c5");
      drawGunnerMagazine(machineIndex);
      fillRound(-20, 24, 40, 13, 6, "rgba(23,35,28,0.82)");
      text(`${machineIndex + 1} · 强${state.gunnerLevel}`, 0, 30.5, 7, "#fff4c5");
      ctx.restore();
      drawDefenseDurability(position, state.gunnerHealth[machineIndex], 41);
    }
  }

  const sniperIndex = state.specialSlots.sniper;
  if (state.unlocks.sniper && Number.isInteger(sniperIndex)) {
    const position = GUN_SLOTS[sniperIndex];
    if (!gunnerOperational(sniperIndex)) {
      drawBrokenDefense(position, `枪${sniperIndex + 1}`, 41);
    } else {
      ctx.save();
      ctx.translate(position.x, position.y);
      ctx.fillStyle = "#344f69";
      ctx.strokeStyle = "#17231c";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 4, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(3, -28);
      ctx.stroke();
      ctx.fillStyle = "#66d9ff";
      ctx.beginPath();
      ctx.arc(3, -19, 3, 0, Math.PI * 2);
      ctx.fill();
      drawGunnerMagazine(sniperIndex);
      fillRound(-20, 24, 40, 13, 6, "rgba(23,35,28,0.82)");
      text(`${sniperIndex + 1} · 强${state.gunnerLevel}`, 0, 30.5, 7, "#fff4c5");
      ctx.restore();
      drawDefenseDurability(position, state.gunnerHealth[sniperIndex], 41);
    }
  }
}

function drawProjectile(projectile) {
  const color = ammoMeta[projectile.ammoType]?.color || "#ffc43d";
  const depth = roadDepthScale(projectile.y);
  const renderY = projectile.y - projectile.height;
  const direction = Math.atan2(projectile.vy, projectile.vx);

  ctx.save();
  ctx.translate(projectile.x, projectile.y + 1);
  const shadowAlpha = projectile.kind === "shell"
    ? lerp(0.3, 0.08, clamp(projectile.height / 120, 0, 1))
    : 0.17;
  ctx.fillStyle = `rgba(13,22,17,${shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, (projectile.kind === "shell" ? 8 : 5) * depth, 2.2 * depth, direction, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(projectile.x, renderY);
  ctx.rotate(direction + Math.PI / 2);
  if (projectile.kind === "shell") {
    ctx.scale(depth, depth);
    ctx.shadowColor = color;
    ctx.shadowBlur = 7;
    ctx.fillStyle = color;
    ctx.strokeStyle = "#382345";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, -2);
    ctx.lineTo(5, 8);
    ctx.lineTo(-5, 8);
    ctx.lineTo(-6, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(-5, 2, 10, 3);
  } else {
    const streak = projectile.weapon === "sniper" ? 22 : 13;
    ctx.shadowColor = color;
    ctx.shadowBlur = projectile.weapon === "sniper" ? 10 : 6;
    ctx.strokeStyle = color;
    ctx.lineWidth = projectile.weapon === "sniper" ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(0, streak);
    ctx.lineTo(0, -3);
    ctx.stroke();
    ctx.strokeStyle = "#fff4c5";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles() {
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  for (const f of state.floaters) {
    ctx.globalAlpha = clamp(f.life / 0.35, 0, 1);
    text(f.value, f.x, f.y, 13, f.color);
  }
  ctx.globalAlpha = 1;
}

function drawWaveLabel() {
  if (!state.waveActive && state.wave < waveBook.length && state.waveTimer > 0) {
    fillRound(232, 122, 128, 28, 14, "rgba(23,35,28,0.78)");
    text(currentStageWave() === 1 ? "关卡准备" : "下一波", 267, 136, 11, "#9ac4a2");
    text(Math.max(1, Math.ceil(state.waveTimer)), 334, 136, 15, "#fff4c5");
  }
  const currentWave = waveBook[state.wave];
  if (currentWave?.type === "boss" && state.waveActive) {
    fillRound(232, 122, 128, 28, 14, "rgba(130,39,49,0.9)");
    text(currentWave.bossName, 296, 136, 12, "#fff4c5");
  }
}

function drawShopIcon(key, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#17231c";
  ctx.fillStyle = color;
  ctx.lineWidth = 3;

  if (key === "production") {
    for (let i = -1; i <= 1; i++) {
      fillRound(i * 7 - 3, -14, 6, 25, 2, "#ffc43d");
      strokeRound(i * 7 - 3, -14, 6, 25, 2, "#8d531a", 1.8);
    }
  } else if (key === "gunner") {
    ctx.fillStyle = "#ffd09b";
    ctx.beginPath();
    ctx.arc(0, -8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#4c633d";
    ctx.beginPath();
    ctx.arc(0, -11, 8, Math.PI, Math.PI * 2);
    ctx.lineTo(8, -9);
    ctx.lineTo(-8, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#17231c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(2, -1);
    ctx.lineTo(5, -19);
    ctx.stroke();
  } else if (key === "cannon") {
    fillRound(-7, -16, 14, 25, 4, color);
    strokeRound(-7, -16, 14, 25, 4, "#17231c", 3);
    ctx.beginPath();
    ctx.arc(0, 9, 13, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = "#ffd09b";
    ctx.beginPath();
    ctx.arc(0, -8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    roundedRect(-9, -1, 18, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, 15);
    ctx.lineTo(-10, 22);
    ctx.moveTo(7, 15);
    ctx.lineTo(10, 22);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShop() {
  ctx.fillStyle = "#17231c";
  ctx.fillRect(0, SHOP_TOP, W, H - SHOP_TOP);
  ctx.fillStyle = "#2b3c31";
  ctx.fillRect(0, SHOP_TOP, W, 6);

  shop.forEach((item, index) => {
    const columnWidth = W / shop.length;
    const x = 5 + index * columnWidth;
    const w = columnWidth - 10;
    const cost = item.cost();
    const maxed = item.maxed?.() || false;
    const affordable = !maxed && state.coins >= cost;
    const label = typeof item.label === "function" ? item.label() : item.label;
    const status = item.status ? item.status() : `LV.${item.level()}`;
    const buttonLabel = maxed ? "已满" : item.buttonLabel ? item.buttonLabel() : "升级";

    fillRound(x, SHOP_TOP + 13, w, 128, 7, affordable ? "#fff4c5" : "#b7b49e");
    strokeRound(x, SHOP_TOP + 13, w, 128, 7, "#0d1711", 3);
    ctx.fillStyle = item.color;
    ctx.fillRect(x + 3, SHOP_TOP + 16, w - 6, 44);
    drawShopIcon(item.key, x + 22, SHOP_TOP + 38, item.color);
    text(label, x + 62, SHOP_TOP + 34, 11, "#17231c");
    text(status, x + 62, SHOP_TOP + 51, 8, "#315340", "center", 800);
    if (!maxed) drawCoin(x + 20, SHOP_TOP + 100, 8);
    text(maxed ? "MAX" : String(cost), x + 60, SHOP_TOP + 100, 14,
      affordable ? "#17231c" : "#6f7067");
    fillRound(x + 10, SHOP_TOP + 116, w - 20, 16, 8, affordable ? "#ffc43d" : "#7c7e74");
    text(buttonLabel, x + w / 2, SHOP_TOP + 124, 9, affordable ? "#17231c" : "#d5d2bd");
  });
}

function draw() {
  ctx.save();
  drawBackground();
  drawBelt();
  drawRoad();
  drawDefenseRows();
  const ammoByDepth = [...state.ammoDrops].sort((a, b) => a.y - b.y);
  for (const ammo of ammoByDepth) drawAmmo(ammo);
  const enemiesByDepth = [...state.enemies].sort((a, b) => a.y - b.y);
  for (const enemy of enemiesByDepth) drawEnemy(enemy);
  for (const projectile of state.projectiles) drawProjectile(projectile);
  drawDepot();
  for (const worker of state.workers) drawWorker(worker);
  for (let i = 0; i < state.gunnerCount; i++) {
    if (!gunnerSpecialAt(i)) drawGun(GUN_SLOTS[i], i);
  }
  drawExtraWeapons();
  for (let i = 0; i < state.cannonCount; i++) {
    const type = cannonSpecialAt(i) || "cannon";
    drawCannon(CANNON_SLOTS[i], i, type);
  }
  drawFocusedDefense();
  drawRepairProgress();
  drawBeltStatus();
  drawWaveLabel();
  drawParticles();
  drawHeader();
  drawShop();

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(238,90,72,${state.flash * 0.28})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
