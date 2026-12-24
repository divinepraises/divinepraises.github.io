import { getData, replaceCapsWords } from "./script.js";
const address = `Text\\English`;

const response = await fetch("./Text/English/horologion/general_texts.json");
const data = await response.json();

export const postfeast = data.postfeast;
export const forefeast = data.forefeast;

export const cross = `<span class="redtext"><b>†</b></span>`;

export const glory = `${cross} ${data.glory}.`;

export const andNow = data.andNow;

export const gloryAndNow = `${glory} ${andNow}`;

export const LHM = data.lhm;
export const GTL = data.gtl;
export const TYL = data.tyl;

export const st = data.saint;

export const theotokionRefrain = data.theotokionRefrain;
export const hirmosName = `<span class="rubric">${data.hirmosName}: </span>`;

export const functionNames = data.functionNames;

export function StEphremPrayer(priest, short = false, replaced = false) {
  var res = "";

  if (replaced)
    return (
      res +
      `<div class="rubric">${cross} Three prostrations with no words are made here instead of the prayer of St. Ephrem.</div><br>`
    );
  else res += `<div class=subhead>Prayer of St. Ephrem the Syrian</div><br>`;

  const stEphrem = data.st_ephrem;
  for (let verse of stEphrem.slice(0, 3)) {
    res += `${cross} ${verse} <div class="rubric">Prostration.</div>`;
  }
  if (short) return res + "<br>";
  res += `<br> <div class="rubric">Then twelve bows, repeating these three verses for four times:</div>`;
  for (let verse of stEphrem.slice(3, stEphrem.length)) {
    res += `${cross} ${verse} <br>`;
  }
  res += `<br> ${cross} ${stEphrem.slice(0, 3).join(" ")} <div class="rubric">Prostration.</div><br>`;
  res += `${trisagionToPater(priest)} ${LHM} <span class="redtext">(12)</span><br><br>`;
  return res;
}

export const moreHonorable = `${data.moreHonorable}`;

export const inTheName = `${data.inTheName}`;

export function trisagionToPater(priest) {
  return `${cross} ${data.trisagion} <span class="redtext">(3)</span><br><br>
		${glory} ${andNow}<br><br>
		${data.trinity}<br><br>
		${data.lhm} <span class="redtext">(3)</span><br><br>
		${glory} ${andNow}<br><br>
		${data.ourFather}<br><br>
		${getOurFatherEnding(priest)}<br><br>
		<span class="redtext">Choir:</span> ${data.amen}<br><br>`;
}

export const tripleAlleluiaOnly = `${cross} ${data.tripleAlleluia} <span class="redtext">(3)</span>`;

export const tripleAlleluia = `${glory} ${andNow}<br>
	${tripleAlleluiaOnly}<br>`;

export async function usualBeginning(
  priest,
  season,
  seasonWeek,
  dayOfWeek,
  vespers = false,
) {
  var HK;
  if (
    season === "EasterWeek" ||
    (season === "Pentecost" &&
      (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4)))
  ) {
    HK = `${(await getData(`${address}\\triodion\\EasterWeek\\00_major.json`))["troparion"].join("")} <span class="redtext">(3)</span><br><br>`;
  } else if (
    season === "Pentecost" &&
    ((seasonWeek > 5 && seasonWeek < 7) || (seasonWeek === 5 && dayOfWeek >= 4))
  ) {
    HK = "";
  } else if (
    season === "Pentecost" &&
    seasonWeek === 7 &&
    dayOfWeek === 1 &&
    vespers
  ) {
    HK = `<div class="rubric">All kneel for the following prayer:</div>${data.heavenlyKing}<br><br>`;
  } else {
    HK = `${data.gloryBeToYou}<br><br>${data.heavenlyKing}<br><br>`;
  }
  return `${cross} ${getBeginning(priest)}<br><br>
		<span class="redtext">Choir:</span> ${data.amen}<br><br>
		${HK}
		${trisagionToPater(priest)}
		${data.lhm} <span class="redtext">(12)</span><br><br>
		${glory} ${andNow}`;
}
export const comeLetUs = `${cross} ${data.clw1}<br><br>
		${cross} ${data.clw2}<br><br>
		${cross} ${data.clw3} `;

export function getBeginning(withPriest) {
  if (withPriest == "1") {
    return `<span class="redtext">${functionNames["priest"]}</span> <b>${data.blessedBeOurGod}</b> `;
  } else {
    return `<span class="redtext">${functionNames["leader"]}</span> ${data.zamolytv} `;
  }
}

export function HeWhoIs(withPriest) {
  if (withPriest == "1") {
    return `<span class="redtext">${functionNames["priest"]}</span> <b>${data.HeWhoIs}</b> `;
  } else {
    return `<span class="redtext">${functionNames["leader"]}</span> ${data.zamolytv} `;
  }
}

function getOurFatherEnding(withPriest) {
  if (withPriest == "1") {
    return `<span class="redtext">${functionNames["priest"]}</span> ${cross} <b>${data.forTheKingdom}</b> `;
  } else {
    return `<span class="redtext">${functionNames["leader"]}</span> ${data.JesusPrayer}`;
  }
}

export function prayerBlessingMayGodBeGracious(withPriest, hour = "") {
  if (withPriest === "0") {
    return `<span class="redtext">${functionNames["leader"]}</span> ${data.zamolytv} `;
  } else if (hour === "1hour" || hour === "9hour" || hour === "nocturn") {
    return `<span class="redtext">${functionNames["priest"]}</span> ${cross} <b>${data.mayGodBeGracious}</b> `;
  } else {
    return `<span class="redtext">${functionNames["priest"]}</span> ${cross} <b>${data.zamolytv}</b> `;
  }
}

export function giveTheBlessing(withPriest) {
  if (withPriest == "1") {
    return `${data.giveTheBlessing}`;
  } else {
    return `${data.LordBless}`;
  }
}

export function dismissalMajor(
  dayOfWeek,
  seasonWeek,
  season,
  withPriest,
  isGreatVespers,
  prePostFeast,
  saintNames,
  TheotokosDismissal,
  specialDismissal,
  crossDismissal,
) {
  var text;
  var replacements = {};
  const dismissalDeceased =
    ((season === "Forelent" && seasonWeek === 2) ||
      (season === "Pentecost" && seasonWeek === 6)) &&
    dayOfWeek === 6;
  if (withPriest === "1" && !dismissalDeceased) {
    text = `<span class="redtext">${functionNames["priest"]}</span> ${cross} <b>${data.priestDismissalMajor}</b> `;
  } else if (withPriest === "0" && !dismissalDeceased) {
    text = `<span class="redtext">${functionNames["leader"]}</span> ${data.layDismissalMajor}`;
  } else if (withPriest === "1" && dismissalDeceased) {
    text = `<span class="redtext">${functionNames["priest"]}</span> ${cross} <b>${data.priestDismissalDeceased}</b> `;
  } else {
    text = `<span class="redtext">${functionNames["leader"]}</span> ${data.layDismissalDeceased}`;
  }
  if (TheotokosDismissal != "")
    TheotokosDismissal = replaceCapsWords(data.dismissalTheotokos, {
      SAINT: TheotokosDismissal,
    });

  if (dayOfWeek === 0 && !isGreatVespers && !(season === "Pentecost"))
    replacements = {
      SUNDAY: data.dismissalsWeekdays[0],
      WEEKDAY: "",
      THURSDAY: "",
      CHURCH: data.dismissalChurch,
      THEOTOKOS: TheotokosDismissal,
    };
  else if (specialDismissal != "")
    replacements = {
      SUNDAY: specialDismissal,
      WEEKDAY: "",
      THURSDAY: "",
      CHURCH: "",
      THEOTOKOS: TheotokosDismissal,
    };
  else if (dayOfWeek === 0 && isGreatVespers)
    replacements = {
      SUNDAY: data.dismissalsWeekdays[0],
      WEEKDAY: "",
      THURSDAY: "",
      CHURCH: "",
      THEOTOKOS: TheotokosDismissal,
    };
  else if (isGreatVespers || prePostFeast === "postfeast")
    replacements = {
      SUNDAY: specialDismissal,
      WEEKDAY: "",
      THURSDAY: "",
      CHURCH: "",
      THEOTOKOS: TheotokosDismissal,
    };
  else if (dayOfWeek === 4)
    replacements = {
      SUNDAY: "",
      WEEKDAY: "",
      THURSDAY: data.dismissalsWeekdays[4],
      CHURCH: data.dismissalChurch,
      THEOTOKOS: TheotokosDismissal,
    };
  else if (dayOfWeek === 6)
    replacements = {
      SUNDAY: "",
      WEEKDAY: data.dismissalsWeekdays[6],
      THURSDAY: data.dismissalsWeekdays[4] + data.dismissalsWeekdays[7],
      CHURCH: data.dismissalChurch,
      THEOTOKOS: TheotokosDismissal + ";",
    };
  else
    replacements = {
      SUNDAY: "",
      WEEKDAY: data.dismissalsWeekdays[dayOfWeek],
      THURSDAY: "",
      CHURCH: data.dismissalChurch,
      THEOTOKOS: TheotokosDismissal + ";",
    };

  if (!Array.isArray(saintNames)) saintNames = [saintNames];

  if (!isGreatVespers) {
    if (saintNames.length === 1 && saintNames[0] === "")
      replacements["SAINT"] = "";
    else
      replacements["SAINT"] =
        `${data.dismissalSaints} ${saintNames.join(", ")}`;
  } else if (
    (TheotokosDismissal !== "" ||
      specialDismissal != "" ||
      crossDismissal != "") &&
    saintNames[0] === ""
  ) {
    // feast of the Lord of our Lady, no saints
    replacements["SAINT"] = "";
  } else if (
    (TheotokosDismissal !== "" ||
      specialDismissal != "" ||
      crossDismissal != "") &&
    !prePostFeast
  ) {
    // feast of the Lord or our Lady, where one can mention saints (Pokrov, Circumscision)
    replacements["SAINT"] = `${data.dismissalSaints} ${saintNames.join(",")}`;
  } else {
    // feast of a saint, can be within post-feast
    replacements["SAINT"] =
      `${data.dismissalSaints} ${saintNames[0]}${data.dismissalSaintsSolemn}`;
    if (saintNames.length > 1)
      replacements["SAINT"] += saintNames.slice(1, saintNames.length).join(",");
  }

  if (crossDismissal != "") {
    replacements["WEEKDAY"] = ";" + data.dismissalsWeekdays[5] + crossDismissal;
    replacements["THURSDAY"] = "";
    replacements["CHURCH"] = "";
  }

  return `${replaceCapsWords(text, replacements)}<br><br><span class="redtext">Choir:</span> ${amen}`;
}

function dismissalMinor(withPriest, dayOfWeek, specialDismissal) {
  var text, replacementDict;
  if (withPriest == "1") {
    text = `<span class="redtext">${functionNames["priest"]}</span> ${cross} <b>${data.priestDismissalMinor}</b> `;
  } else {
    text = `<span class="redtext">${functionNames["leader"]}</span> ${data.layDismissalMinor}`;
  }
  if (specialDismissal) replacementDict = { SUNDAY: specialDismissal };
  else if (dayOfWeek === 0)
    replacementDict = { SUNDAY: data.dismissalsWeekdays[0] };
  else replacementDict = { SUNDAY: "" };

  return replaceCapsWords(text, replacementDict);
}

export async function endingBlockMinor(
  withPriest,
  dayOfWeek,
  specialDismissal,
  isPentecost = false,
  omitPreGlory = false,
) {
  var gn = "";
  if (withPriest === "1" && !omitPreGlory) {
    let priestlyExclamationsData = await getData(
      `${address}\\horologion\\priestly_exclamations.json`,
    );
    gn = `${priestlyExclamationsData["Christ"]}<br><br>`;
  }
  if (isPentecost) {
    gn += `${(await getData(`${address}\\triodion\\EasterWeek\\00_major.json`))["troparion"].join("* ")}`;
  } else {
    gn += `${glory}* ${andNow}`;
  }

  return `${gn}*
	        ${LHM} ${LHM} ${LHM}* ${giveTheBlessing(withPriest)}<br><br>
	        ${dismissalMinor(withPriest, dayOfWeek, specialDismissal)}<br><br>
	        <span class="redtext">Choir:</span> ${data.amen}<br>
	        `;
}

export const prayerOfTheHours = `${data.prayerOfTheHours}`;
export const amen = `${data.amen}`;
export const itIsTrulyRight = `${data.itIsTruly} ${data.moreHonorable}`;

export const wePraise = `${cross} ${data.wePraise}`;
export const letUsBless = `${cross} ${data.letUsBless}`;
export const gloryGospel = data.gloryGospel;

export async function lesserDoxology(hour, isLenten = false) {
  const dox = await getData(`Text\\English\\horologion\\lesser_doxology.json`);
  const replacementDict = { DAYPART: dox[hour] };
  const head = `<div class="subhead">Lesser Doxology</div><br>`;
  var prostrations = "";
  if (isLenten)
    prostrations = `<div class="rubric">${cross} Three bows with no words are made after the doxology.</div>`;
  if (hour === "vespers") {
    // vespers uses only the 2nd part
    return `${head}${replaceCapsWords(dox["2"], replacementDict)} ${prostrations}`;
  }
  return `${head}${replaceCapsWords(dox["1"], replacementDict)} ${replaceCapsWords(dox["2"], replacementDict)} ${prostrations}`;
}

export async function getCommonText(textType, dayData) {
  if (Array.isArray(dayData["type"])) {
    var texts = [];
    for (let [i, name] of dayData["name"].entries()) {
      if (dayData["type"][i] === "") continue;
      texts.push(
        getCommonText(textType, { name: name, type: dayData["type"][i] }),
      );
    }
    return (await Promise.all(texts)).flat();
  } else {
    return [
      replaceCapsWords(
        (await getData(`${address}\\menaion\\common\\${dayData["type"]}.json`))[
          textType
        ],
        { NAME: dayData["name"] },
      ),
    ];
  }
}

export async function getCommonTextArray(textType, dayData) {
  var ret;
  if (textType in dayData) ret = dayData[textType];
  else ret = await getCommonText(textType, dayData);
  if (!Array.isArray(ret)) ret = [ret];
  return ret;
}

export function getTextIfArray(textOrArray) {
  if (Array.isArray(textOrArray)) return textOrArray[0];
  else return textOrArray;
}
