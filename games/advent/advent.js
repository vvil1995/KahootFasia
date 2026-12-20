"use strict";

(() => {
  const panel = $("#adventPanel");
  const board = $("#adventBoard");
  const title = $("#adventTitle");
  const message = $("#adventMessage");
  const action = $("#adventAction");
  const challenge = $("#adventChallenge");
  const rewardImage = $("#adventReward");
  const welcome = "Benvingut a Fàsia Advent! Durant aquests 13 dies hauràs de superar reptes nadalencs per aconseguir regals exclusius. Ajuda els animals de Fàsia Verse i gaudeix de la màgia del Nadal!";
  const activities = { lostGifts: playLostGifts, catchOrnaments: startCatchOrnaments, decorateTree: startDecorateTree, lightTree: startLightTree, snowBattle: startSnowBattle, delivery: startDelivery, hiddenStar: startHiddenStar, grinchMaze: startGrinchMaze, snowRoll: startSnowRoll, talentShow: startTalent, christmasQuest: startQuest };
  const catchStage = $("#adventCatch");
  const treeStage = $("#adventTree");
  const lightsStage = $("#adventLights");
  const snowStage = $("#adventSnow");
  const deliveryStage = $("#adventDelivery");
  const starStage = $("#adventStar");
  const grinchStage = $("#adventGrinch");
  const rollStage = $("#adventRoll");
  let stopActivity;
  let profileId;
  let profile;
  let viewVersion = 0;

  const ownershipColumn = reward => reward.character ? "owned_skins" : "owned_frames";
  const owns = day => day.reward && normalizeOwnedSkins(profile?.[ownershipColumn(day.reward)]).includes(day.reward.id);

  function switchView(id) {
    viewVersion++;
    if (stopActivity) {
      stopActivity();
      stopActivity = null;
    }
    for (const element of [$("#adventCover"), $("#adventCalendar"), panel, catchStage, treeStage, lightsStage, snowStage, deliveryStage, starStage, grinchStage, rollStage, $("#adventTalent"), $("#adventQuest")]) {
      element.classList.toggle("hidden", element.id !== id);
    }
    window.scrollTo(0, 0);
  }

  async function readProfile(id) {
    const rows = await api(`profiles?id=eq.${id}&select=owned_skins,owned_frames,challenge_state&limit=1`);
    if (!rows?.[0]) throw new Error("Perfil no trobat");
    return rows[0];
  }

  async function updateProfile(column, transform) {
    const id = profileId;
    for (let attempt = 0; attempt < 5; attempt++) {
      const row = await readProfile(id);
      const oldValue = row[column];
      const nextValue = transform(oldValue);
      if (nextValue === oldValue) return row;
      // Compare against the value just read so concurrent Advent writes can retry.
      const filter = oldValue === null ? "is.null" : `eq.${encodeURIComponent(JSON.stringify(oldValue))}`;
      const rows = await api(`profiles?id=eq.${id}&${column}=${filter}&select=owned_skins,owned_frames,challenge_state`, {
        method: "PATCH",
        body: JSON.stringify({ [column]: nextValue }),
      });
      if (rows?.[0]) return rows[0];
    }
    throw new Error("El perfil ha canviat mentre es desava");
  }

  function showPanel(heading, text, label, onAction, reward) {
    switchView("adventPanel");
    panel.classList.remove("celebrate");
    challenge.classList.add("hidden");
    title.textContent = heading;
    message.textContent = text;
    action.textContent = label;
    action.onclick = onAction;
    $("#adventPanelBack").classList.toggle("hidden", onAction === openCalendar);
    action.disabled = false;
    action.classList.toggle("hidden", !label);
    rewardImage.classList.toggle("hidden", !reward);
    if (reward) {
      rewardImage.src = reward.image;
      rewardImage.alt = reward.name;
    }
    title.focus();
  }

  function renderCalendar() {
    const focusedDay = board.contains(document.activeElement) && document.activeElement.dataset.day;
    board.replaceChildren();
    for (const day of fasiaAdventDays) {
      const door = document.createElement("button");
      const [x, y, width, height] = day.position;
      Object.assign(door.style, { left: x + "%", top: y + "%", width: width + "%", height: height + "%" });
      door.type = "button";
      door.className = "advent-door";
      door.dataset.day = day.day;
      const available = fasiaAdventIsOpen(day.day);
      const completed = available && (day.progressKey ? profile?.challenge_state?.[day.progressKey] && owns(day) : owns(day));
      const prize = day.reward;
      door.dataset.state = completed ? "complete" : available ? "available" : "locked";
      door.textContent = day.day;
      const status = completed ? `Completat. ${prize.name}` : available ? "Disponible" : "Bloquejat";
      door.setAttribute("aria-label", `${day.day} de desembre. ${status}`);
      if (completed) {
        const image = document.createElement("img");
        image.src = prize.image;
        image.alt = "";
        door.append(image);
      }
      if (completed) {
        const icon = document.createElement("small");
        icon.textContent = "✓";
        icon.setAttribute("aria-hidden", "true");
        door.append(icon);
      }
      door.onclick = () => openDay(day);
      board.append(door);
      if (focusedDay === String(day.day)) door.focus({ preventScroll: true });
    }
  }

  async function openCalendar() {
    const fromAnotherView = $("#adventCalendar").classList.contains("hidden");
    switchView("adventCalendar");
    if (fromAnotherView) $("#adventCoverBack").focus();
    renderCalendar();
    const version = viewVersion;
    try {
      const row = await readProfile(profileId);
      if (version !== viewVersion) return;
      profile = row;
      for (const talent of fasiaAdventDays.filter(day => day.progressKey)) {
        if (!row.challenge_state?.[talent.progressKey] || owns(talent)) continue;
        await persistReward(talent, version);
        if (version !== viewVersion) return;
      }
      renderCalendar();
    } catch (error) {
      console.error("Fàsia Advent", error);
      if (version === viewVersion) {
        showPanel("Calendari", "Ara mateix no hem pogut carregar el teu progrés.", "Torna-ho a provar", openCalendar);
      }
    }
  }

  async function openDay(day) {
    const heading = `${day.day} de desembre`;
    const back = "Torna al calendari";
    if (!fasiaAdventIsOpen(day.day)) {
      showPanel(heading, `Pots obrir aquesta finestra a partir del ${day.day} de desembre de 2026.`, back, openCalendar);
    } else if (day.progressKey) {
      if (profile?.challenge_state?.[day.progressKey] && !owns(day)) return saveProgressReward(day);
      return activities[day.game](day);
    } else if (owns(day)) {
      if (day.game === "catchOrnaments" || day.game === "decorateTree" || day.game === "lightTree" || day.game === "snowBattle" || day.game === "delivery" || day.game === "hiddenStar" || day.game === "grinchMaze" || day.game === "snowRoll") {
        showPanel("Repte completat!", `Has aconseguit ${day.reward.name}.`, "Torna a jugar", () => activities[day.game](day), day.reward);
      } else {
        showPanel("Repte completat!", `Has aconseguit ${day.reward.name}.`, back, openCalendar, day.reward);
      }
    } else if (!activities[day.game]) {
      showPanel(heading, "La sorpresa s’està preparant. Torna més endavant!", back, openCalendar);
    } else if (day.day === 1 && !profile?.challenge_state?.advent2026WelcomeSeen) {
      showPanel("Fàsia Advent", welcome, "Comencem!", async () => {
        action.disabled = true;
        const version = viewVersion;
        try {
          const row = await updateProfile("challenge_state", state => state?.advent2026WelcomeSeen
            ? state : { ...state, advent2026WelcomeSeen: true });
          if (version !== viewVersion) return;
          profile = row;
          currentProfile.challenge_state = row.challenge_state;
          if (owns(day)) openDay(day);
          else activities[day.game](day);
        } catch (error) {
          console.error("Fàsia Advent", error);
          if (version === viewVersion) showPanel("Fàsia Advent", "No hem pogut desar el teu progrés.", "Torna-ho a provar", () => openDay(day));
        }
      });
    } else activities[day.game](day);
  }

  async function finish(day, delivered) {
    if (delivered < 7) {
      showPanel("Bona feina!", `Has entregat ${delivered} de 10 regals. Amb una mica més de pràctica, segur que ajudes el Pare Noel a entregar-ne 7!`, "Torna-ho a intentar", () => playLostGifts(day));
      return;
    }
    return saveReward(day, `Has entregat ${delivered} de 10 regals. Ja pots equipar ${day.reward.name} al teu perfil!`,
      `Has entregat ${delivered} de 10 regals. Estem desant la recompensa…`);
  }

  function startCatchOrnaments(day) {
    switchView("adventCatch");
    stopActivity = playAdventCatch(catchStage, () => {
      stopActivity = null;
      saveReward(day, "Fantàstic! Ja tenim totes les decoracions preparades. Demà decorarem l'arbre de Nadal de Fàsia Verse!",
        "Estem desant la recompensa…");
    }, openCalendar);
  }

  function startDecorateTree(day) {
    switchView("adventTree");
    const version = viewVersion;
    stopActivity = playAdventTree(treeStage, () => persistReward(day, version), openCalendar,
      () => startDecorateTree(day));
  }

  function startLightTree(day) {
    switchView("adventLights");
    const version = viewVersion;
    stopActivity = playAdventLights(lightsStage, day.reward, () => persistReward(day, version),
      openCalendar, () => startLightTree(day));
  }

  function startSnowBattle(day) {
    switchView("adventSnow");
    const version = viewVersion;
    stopActivity = playAdventSnowBattle(snowStage, day.reward, () => persistReward(day, version),
      openCalendar, () => startSnowBattle(day));
  }

  async function startQuest(day) {
    switchView("adventQuest");
    const version = viewVersion;
    try {
      const {playAdventure} = await import("./platformer/game.mjs");
      if (version !== viewVersion) return;
      const cast = fasiaAdventDays.map(d => d.reward).filter(r => r?.character && r.id !== day.reward.id);
      stopActivity = playAdventure($("#adventQuest"), openCalendar, openCalendar, cast, () => persistCompletion(day, version));
    } catch {
      if (version === viewVersion) showPanel("Hulk, salvem el Nadal!", "No hem pogut carregar el joc.", "Torna-ho a provar", () => startQuest(day));
    }
  }

  function startTalent(day) {
    switchView("adventTalent");
    stopActivity = playTalentShow($("#adventTalent"), openCalendar, () => saveProgressReward(day), day.day);
  }

  async function persistCompletion(day, version) {
    const row = await updateProfile("challenge_state", state => state?.[day.progressKey]
      ? state : { ...state, [day.progressKey]: true });
    if (version !== viewVersion) return;
    profile = row;
    currentProfile.challenge_state = row.challenge_state;
    await persistReward(day, version);
  }

  async function saveProgressReward(day) {
    showPanel("Repte superat!", "Estem desant el resultat…");
    const version = viewVersion;
    try {
      await persistCompletion(day, version);
      if (version !== viewVersion) return;
      showPanel(day.reward.name + " desbloquejat!", "Ja pots equipar el " + day.reward.name + " al teu perfil.",
        "Torna a jugar", () => activities[day.game](day), day.reward);
    } catch {
      if (version === viewVersion) showPanel("Repte superat!", "Encara no s’ha pogut desar el resultat.",
        "Torna a desar-lo", () => saveProgressReward(day));
    }
  }

  function startSnowRoll(day) {
    switchView("adventRoll");
    stopActivity = playAdventSnowRoll(rollStage, openCalendar, () =>
      saveReward(day, "Quin ninot de neu més espectacular! Has desbloquejat el Pingüí Ninot de Neu!", "Estem desant la recompensa…"));
  }

  function startGrinchMaze(day) {
    switchView("adventGrinch");
    stopActivity = playAdventGrinchMaze(grinchStage, openCalendar, () =>
      saveReward(day, "Ho has aconseguit! Has robat tots els regals de Nadal. Ni els elfs han pogut aturar-te!", "Estem desant la recompensa…"));
  }

  function startHiddenStar(day) {
    switchView("adventStar");
    stopActivity = playAdventHiddenStar(starStage, openCalendar, () =>
      saveReward(day, "Tens una vista d'elf! Has aconseguit trobar tots els regals amagats!", "Estem desant la recompensa…"));
  }

  function startDelivery(day) {
    switchView("adventDelivery");
    stopActivity = playAdventDelivery(deliveryStage, openCalendar, () =>
      saveReward(day, "Ho heu aconseguit! Gràcies al Hulk Pare Noel i al Capibara Ren, tots els nens i nenes tindran els seus regals de Nadal!",
        "Estem desant la recompensa…"));
  }

  async function persistReward(day, version) {
    const column = ownershipColumn(day.reward);
    const row = await updateProfile(column, raw => {
      const ids = normalizeOwnedSkins(raw);
      return ids.includes(day.reward.id) ? raw : [...new Set([...ids, day.reward.id])];
    });
    if (version !== viewVersion) return;
    profile = row;
    currentProfile[column] = row[column];
  }

  async function saveReward(day, success, saving) {
    showPanel("Repte superat!", saving);
    const version = viewVersion;
    try {
      await persistReward(day, version);
      if (version !== viewVersion) return;
      if (day.game === "catchOrnaments") {
        showPanel("🎉 Gat Elf desbloquejat!", success, "Torna a jugar", () => startCatchOrnaments(day), day.reward);
      } else if (day.game === "snowRoll") {
        showPanel("Pingüí Ninot de Neu desbloquejat!", success, "Torna a jugar", () => startSnowRoll(day), day.reward);
      } else if (day.game === "grinchMaze") {
        showPanel("Os Polar Grinch desbloquejat!", success, "Torna a jugar", () => startGrinchMaze(day), day.reward);
      } else if (day.game === "hiddenStar") {
        showPanel("Panda Elf de Nadal desbloquejat!", success, "Torna a jugar", () => startHiddenStar(day), day.reward);
      } else if (day.game === "delivery") {
        showPanel("Capibara Ren desbloquejat!", success, "Torna a jugar", () => startDelivery(day), day.reward);
      } else {
        showPanel("🎉 Repte superat!", success, "Torna al calendari", openCalendar, day.reward);
      }
      panel.classList.add("celebrate");
    } catch (error) {
      console.error("Fàsia Advent", error);
      if (version === viewVersion) showPanel("Repte superat!", "Encara no hem pogut desar la recompensa.", "Torna a desar-la", () => saveReward(day, success, saving));
    }
  }

  function playLostGifts(day) {
    showPanel("Els regals perduts", "Ajuda el Pare Noel a entregar els regals. Tria el regal amb la resposta correcta.");
    challenge.classList.remove("hidden");
    const questions = fasiaAdventCreateQuestions(day.operation);
    const choices = $("#adventChoices");
    const feedback = $("#adventFeedback");
    const next = $("#adventNext");
    const progress = $("#adventProgress");
    let index = 0;
    let delivered = 0;

    function renderQuestion() {
      const { expression, correct, choices: answers } = questions[index];
      const label = () => `Pregunta ${index + 1} de 10 · Regals entregats ${delivered} de 10`;
      progress.textContent = label();
      $("#adventSum").textContent = expression;
      feedback.textContent = "";
      next.classList.add("hidden");
      choices.replaceChildren();
      for (const value of answers) {
        const gift = document.createElement("button");
        gift.type = "button";
        gift.className = "advent-gift";
        const icon = document.createElement("span");
        icon.textContent = "🎁";
        icon.setAttribute("aria-hidden", "true");
        gift.append(icon, String(value));
        gift.onclick = () => {
          for (const button of choices.children) button.disabled = true;
          if (value === correct) {
            delivered++;
            gift.classList.add("delivered");
            feedback.textContent = "Regal entregat! 🎁";
          } else feedback.textContent = `La resposta correcta és ${correct}.`;
          progress.textContent = label();
          next.textContent = index === 9 ? "Veure el resultat" : day.operation === "subtract" ? "Següent resta" : "Següent suma";
          next.classList.remove("hidden");
          next.focus();
        };
        choices.append(gift);
      }
    }

    next.onclick = () => {
      index++;
      if (index === questions.length) finish(day, delivered);
      else {
        renderQuestion();
        $("#adventSum").focus();
      }
    };
    renderQuestion();
  }

  $("#openAdvent").onclick = () => {
    if (currentProfile?.role !== "student") return;
    profileId = encodeURIComponent(currentProfile.id);
    profile = currentProfile;
    switchView("adventCover");
    show("fasiaAdvent");
    $("#adventPlay").focus();
  };
  $("#adventPlay").onclick = openCalendar;
  $("#adventCoverBack").onclick = () => {
    switchView("adventCover");
    $("#adventPlay").focus();
  };
  $("#adventPanelBack").onclick = openCalendar;
  $("#adventExit").onclick = () => {
    viewVersion++;
    show("gameSelector");
    $("#openAdvent").focus();
  };
  window.addEventListener("focus", () => {
    if ($("#fasiaAdvent").classList.contains("active") && !$("#adventCalendar").classList.contains("hidden")) openCalendar();
  });
})();
