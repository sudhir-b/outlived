// What the scripts can't work out for themselves. Each date was settled by a third source: an obituary, the club's own
// records or Britannica.

/**
 * [born, died, old]: year, month and day as the history books give them, or less where that's all that's known.
 * `old` says which are in the old calendar, "b", "d" or "bd". -99 is 100 BC.
 */
export const DATES = {
  // Shipped with a mistake, or Wikipedia and Wikidata disagree
  Q122701: ["1824-06-26", "1907-12-17"],         // Lord Kelvin
  Q160499: ["1754-02-02", "1838-05-17"],         // Talleyrand
  Q185801: ["1745-09-16", "1813-04-28"],         // Mikhail Kutuzov
  Q208301: ["1913-02-13", "1982-06-13"],         // Khalid of Saudi Arabia
  Q101286: ["1611-05-16", "1689-08-12"],         // Innocent XI
  Q151869: ["1746-03-27", "1785-02-24"],         // Carlo Bonaparte
  Q232583: ["1628-03-10", "1694-11-30"],         // Marcello Malpighi
  Q223723: ["1738-03-15", "1794-11-28"],         // Cesare Beccaria
  Q41590: ["1907-03-13", "1986-04-22"],          // Mircea Eliade
  Q16409: ["1896-04-28", "1963-12-25"],          // Tristan Tzara
  Q40482: ["1896-12-21", "1968-08-03"],          // Konstantin Rokossovsky
  Q163118: ["1903-06-08", "1987-12-17"],         // Marguerite Yourcenar
  Q216980: ["1863-04-29", "1933-04-29"],         // Constantine Cavafy
  Q209615: ["1598-11-07", "1664-08-27"],         // Francisco de Zurbarán
  Q297838: ["1591-02-17", "1652-11-03"],         // Jusepe de Ribera
  Q311189: ["1559", "1626"],                     // Nurhaci
  Q80823: ["1501", "1536"],                      // Anne Boleyn
  Q676555: ["1182", "1226"],                     // Francis of Assisi
  Q101266: ["1574-05-07", "1655-01-07", "b"],    // Innocent X
  Q191850: ["1568-09-05", "1639-05-21", "b"],    // Tommaso Campanella
  Q52934: ["1682-06-17", "1718-11-30", "bd"],    // Charles XII of Sweden
  Q28975: ["1564-02-26", "1593-05-30", "bd"],    // Christopher Marlowe
  Q96261: ["1326-06-29", "1389-06-15", "bd"],    // Murad I
  Q161872: ["1524-05-28", "1574-12-15", "bd"],   // Selim II
  Q241026: ["810-07-21", "870-09-01", "bd"],     // Al-Bukhari
  Q44265: ["480-03-02", "547-03-21", "bd"],      // Benedict of Nursia
  Q7321: ["1491-12-31", "1557-09-01", "bd"],     // Jacques Cartier
  Q160369: ["1378-12-31", "1458-08-06", "bd"],   // Callixtus III
  Q193752: ["1340-03-06", "1399-02-03", "bd"],   // John of Gaunt
  Q170267: ["1514-12-31", "1564-10-15", "bd"],   // Andreas Vesalius
  Q41615: ["612-05-03", "641-05-25", "bd"],      // Heraclius Constantine
  Q174044: ["1221-05-13", "1263-11-14", "bd"],   // Alexander Nevsky
  Q207717: ["1397-08-05", "1474-11-27", "bd"],   // Guillaume Du Fay
  Q9957: ["1328-10-21", "1398-06-24", "bd"],     // Hongwu Emperor
  Q41608: ["905-05-17", "959-11-09", "bd"],      // Constantine VII
  Q154732: ["15-11-06", "59-03-23", "bd"],       // Agrippina the Younger
  Q61056: ["786-09-14", "833-08-09", "bd"],      // Al-Ma'mun
  Q9700: ["566-04-07", "635-06-25", "bd"],       // Emperor Gaozu of Tang
  Q41622: ["840-01-09", "867-09-24", "bd"],      // Michael III
  Q217637: ["1455-05-03", "1495-10-25", "bd"],   // John II of Portugal
  Q229286: ["1528-11-16", "1572-06-09", "bd"],   // Jeanne d'Albret
  Q523140: ["1489-11-29", "1541-10-18", "bd"],   // Margaret Tudor
  Q211133: ["1478-12-06", "1529-02-02", "bd"],   // Baldassare Castiglione
  Q333359: ["932-08-28", "996-11-20", "bd"],     // Richard I of Normandy
  Q39837: ["1126-04-14", "1198-12-11", "bd"],    // Averroes
  Q112128: ["626-01-11", "680-10-10", "bd"],     // Husayn ibn Ali
  Q55469: ["1924-09-26", "1996-12-19"],          // Marcello Mastroianni
  Q223311: ["1924-12-26", "1965-05-18"],         // Eli Cohen
  Q1677099: ["1914-09-26", "2011-01-23"],        // Jack LaLanne
  Q229351: ["1894-06-16", "1980-03-18"],         // Tamara de Lempicka: she took four years off
  Q155013: ["1822-08-13", "1875-06-14"],         // Heinrich Louis d'Arrest
  Q256580: ["1671-05-25", "1737-07-09"],         // Gian Gastone de' Medici
  Q299675: ["1541-03-25", "1587-10-19", "b"],    // Francesco I de' Medici
  Q176041: ["1546-04-02", "1568-10-03", "bd"],   // Elisabeth of Valois: 1545 to the French, whose year began at Easter
  Q156045: ["1498-11-15", "1558-02-25", "bd"],   // Eleanor of Austria
  Q297065: ["1282-03-24", "1316-12-16", "bd"],   // Öljaitü
  Q157799: ["1170-06-28", "1241-03-28", "bd"],   // Valdemar II of Denmark
  Q41380: ["1000-06-22", "1035-07-02", "bd"],    // Robert I of Normandy

  // Hearts players: Wikidata has only the year, or the obituaries and the London Hearts records say otherwise
  Q4800459: ["1948-09-02", "2002-03-07"],        // Arthur Thomson
  Q4934751: ["1911-01-23", "1991-04-05"],        // Bobby Baxter
  Q5108044: ["1942-05-06", "2023-03-13"],        // Chris Shevlane
  Q20714044: ["1925-06-10", "1997-02-24"],       // Colin Liddell
  Q5232432: ["1948-03-16", "2025-04-22"],        // David Clunie
  Q20639275: ["1942-11-28", "2004-04-07"],       // Davie Johnston
  Q5336466: ["1921-02-08", "2007-06-29"],        // Eddie Rutherford
  Q952773: ["1917-12-07", "2001-05-22"],         // George Hamilton
  Q5545191: ["1936-10-19", "2007-07"],           // George Thomson
  Q6199698: ["1925-07", "2008-11-07"],           // Jimmy Brown: the 1st or the 19th
  Q6200052: ["1916-10-12", "1974-05-16"],        // Jimmy Dykes
  Q6266844: ["1935-01-22", "2013-08-08"],        // Johnny Hamilton
  Q6267815: ["1925-02-03", "2008-12-13"],        // Johnny Urquhart
  Q10516531: ["1950-02-02", "2003-03-07"],       // Murray McDermott
  Q20273876: ["1926-10-28", "2010-09-18"],       // Stirton Smith
  Q7680468: ["1922-11-05", "1967-11-18"],        // Tam McKenzie
  Q7818032: ["1939-08-12", "2019-12-17"],        // Tom White
  Q2958017: ["1934-07-28", "2010-02-10"],        // Willie Polland
};

/** Hearts players who retired before the war but are in the club's Hall of Fame. The rest of the group played after it. */
export const HALL_OF_FAME = ["Q4935691", "Q735743"]; // Bobby Walker, Barney Battles Jr

/** When they played for Hearts, where Wikidata is wrong. From the London Hearts records. */
export const SPELLS = {
  Q970759: [["1951", "1961"]], // Jimmy Murray
};

/** Not to be added. (Killers and murder victims are mostly caught by their descriptions.) */
export const LEAVE_OUT = {
  Q5387572: "Eric Stevenson: Wikidata lists him for Hearts, but he never played a game for them",
  Q131004: "John Bodkin Adams: suspected of killing his patients",
  Q1972440: "Timothy Evans: hanged for another man's murders",
  Q66225: "Alois Hitler Jr.",
  Q438704: "Rob Knox: known only for how he died",
  Q50809266: "Anna Campbell: known only for how she died",
};

/**
 * Never suggested, though a search finds them and anyone who has picked one keeps them. Children and most suicides are
 * left out by rule in extend-people.mjs; these are the ones a rule can't spot.
 */
export const QUIET = {
  // The Nazi leadership, war criminals, terrorists and killers
  Q352: "Adolf Hitler", Q41749: "Joseph Goebbels", Q43067: "Heinrich Himmler", Q57109: "Josef Mengele", Q47906: "Hermann Göring",
  Q28085: "Adolf Eichmann", Q60039: "Reinhard Heydrich", Q75866: "Rudolf Hess", Q76367: "Martin Bormann", Q76975: "Rudolf Höss",
  Q101886: "Joachim von Ribbentrop", Q60045: "Albert Speer", Q75849: "Alfred Rosenberg", Q57123: "Alfred Jodl", Q76361: "Wilhelm Keitel",
  Q76437: "Karl Dönitz", Q78473: "Ernst Kaltenbrunner", Q58583: "Ernst Röhm", Q60087: "Hans Frank", Q650219: "Arthur Seyss-Inquart",
  Q77088: "Klaus Barbie", Q57202: "Magda Goebbels", Q76433: "Eva Braun", Q58036: "Ilse Koch", Q84152: "Amon Göth", Q89383: "Otto Skorzeny",
  Q58030: "Heinrich Müller", Q57154: "Erich Raeder", Q76887: "Wilhelm Frick", Q76984: "Julius Streicher", Q77093: "Fritz Sauckel",
  Q76876: "Baldur von Schirach", Q57237: "Walther Funk", Q153421: "Konstantin von Neurath", Q57136: "Lutz Graf Schwerin von Krosigk",
  Q57175: "Sepp Dietrich", Q65098: "Theodor Eicke", Q57676: "Hermann Fegelein", Q70546: "Wilhelm Ritter von Leeb", Q57201: "Michael Wittmann",
  Q57131: "Hans-Ulrich Rudel", Q63702: "Irma Grese", Q57144: "Walter von Reichenau", Q57176: "Ferdinand Schörner", Q57150: "Hermann Hoth",
  Q57135: "Erich von Manstein", Q57134: "Albert Kesselring", Q76989: "Anton Drexler", Q55415: "Leni Riefenstahl", Q158314: "Klara Hitler",
  Q78500: "Alois Hitler", Q84328: "Paula Hitler", Q698102: "William Patrick Hitler", Q23559: "Benito Mussolini", Q36965: "Ante Pavelić",
  Q152030: "Ion Antonescu", Q151364: "Vidkun Quisling", Q154346: "Jozef Tiso", Q156473: "Ferenc Szálasi", Q158844: "Léon Degrelle",
  Q160847: "Hideki Tojo", Q39464: "Pol Pot", Q379225: "Nuon Chea", Q48231: "Idi Amin", Q162708: "Jean-Bedel Bokassa", Q1316: "Saddam Hussein",
  Q245198: "Željko Ražnatović", Q141829: "Lavrentiy Beria", Q141860: "Nikolai Yezhov", Q1317: "Osama bin Laden", Q186316: "Ayman al-Zawahiri",
  Q2821724: "Abu Bakr al-Baghdadi", Q193968: "Mohammed Omar", Q222134: "Ted Kaczynski", Q485508: "Charles Manson", Q192218: "Ted Bundy",
  Q298364: "Jeffrey Dahmer", Q298252: "John Wayne Gacy", Q44496: "Andréi Chikatilo", Q311634: "Gilles de Rais", Q170846: "Elizabeth Báthory",
  Q2904131: "Jeffrey Epstein", Q187447: "Pablo Escobar", Q312308: "Salvatore Riina", Q180914: "John Wilkes Booth", Q80492: "Gavrilo Princip",
  Q48745: "Lee Harvey Oswald", Q348187: "Leon Czolgosz", Q192519: "Jack Ruby", Q298380: "Ramón Mercader",
  Q47139: "Slobodan Milošević", Q181182: "Hassan Nasrallah", Q188653: "Ahmed Yassin", Q275987: "Clara Petacci",
  Q160467: "Charles Edward, Duke of Saxe-Coburg and Gotha", Q70527: "Gerd von Rundstedt", Q57140: "Walther von Brauchitsch",
  Q70992: "Werner von Blomberg", Q57141: "Günther von Kluge", Q70534: "Fedor von Bock", Q57137: "Paul Ludwig Ewald von Kleist",
  Q57177: "Wolfram von Richthofen", Q57174: "Franz Halder", Q57271: "Helmuth Weidling", Q108576: "Daniel Carleton Gajdusek",
  Q44473: "O. J. Simpson", Q80048: "Al Capone", Q208357: "Lucky Luciano", Q441241: "Frank Lucas",
  // Dictators of the last century or so and the men around them
  Q855: "Joseph Stalin", Q5816: "Mao Zedong", Q41117: "Kim Il Sung", Q10665: "Kim Jong Il", Q29179: "Francisco Franco",
  Q368: "Augusto Pinochet", Q80504: "Nicolae Ceaușescu", Q229162: "Elena Ceaușescu", Q19878: "Muammar Gaddafi", Q118725: "Hafez al-Assad",
  Q53783: "Enver Hoxha", Q75853: "Jorge Rafael Videla", Q152474: "Rafael Trujillo", Q152534: "Alfredo Stroessner",
  Q192667: "Manuel Noriega", Q11270: "Fulgencio Batista", Q164535: "Mobutu Sese Seko", Q10707: "Robert Mugabe", Q209828: "Siad Barre",
  Q44819: "Suharto", Q483672: "Ali Abdullah Saleh", Q38823: "Ruhollah Khomeini", Q57336: "Ali Khamenei", Q12967: "Leopold II of Belgium",
  Q153899: "Enver Pasha", Q188570: "Felix Dzerzhinsky", Q132899: "Vyacheslav Molotov", Q207879: "Andrei Zhdanov",
  Q70542: "Roman von Ungern-Sternberg", Q5721: "Philippe Pétain", Q151983: "Pierre Laval", Q157280: "Stepan Bandera",
  Q20850503: "Yevgeny Prigozhin",
  // Holy figures
  Q302: "Jesus Christ", Q9077: "Moses", Q6577515: "Samuel", Q194064: "Ezekiel", Q9458: "Muhammad", Q39619: "Alī ibn Abī Ṭālib", Q180123: "Fatima",
  Q182914: "Hasan ibn Ali", Q112128: "Husayn ibn Ali", Q314978: "Ali ibn al-Husayn Zayn al-'Abidin", Q311153: "Muhammad al-Baqir",
  Q170046: "Jaafar Al-Sadiq", Q25105: "Ali al-Rida", Q1111208: "Zaynab bint Ali", Q263791: "Hafsa bint Umar ibn Al-Khattab",
  Q144396: "Zaynab bint Jahsh", Q144394: "Zaynab bint Khuzayma", Q1943555: "Sawda bint Zamʿa", Q263829: "Safiyya bint Huyayy",
  Q1164707: "Zainab bint Muhammad", Q2300129: "Ruqayya bint Muhammad", Q2426845: "Umm Kulthum bint Muhammad", Q83322: "Guru Nanak",
  Q312967: "Guru Gobind Singh", Q9422: "Mahavira", Q101054: "Baháʼu'lláh", Q104273: "Báb", Q47102: "Joseph Smith",
  Q483931: "Sathya Sai Baba",
  // Known mostly for how they died
  Q228699: "Sharon Tate", Q113994656: "Mahsa Amini", Q113584: "Grand Duchess Olga Nikolaevna of Russia",
  Q158148: "Grand Duchess Tatiana Nikolaevna of Russia", Q155422: "Grand Duchess Maria Nikolaevna of Russia",
};

/** Names, where Wikipedia's title isn't the usual one. */
export const NAMES = {
  Q238948: "Typhoid Mary",
  Q52925: "Charles XV of Sweden",
  Q52945: "Erik XIV of Sweden",
  Q134128: "Cnut the Great",
  Q44091: "Saint Dominic",
  Q80513: "Saint Cecilia",
  Q77066: "Baron Munchausen",
  Q83297: "John William Strutt, 3rd Baron Rayleigh",
  Q302: "Jesus Christ",
};

/** Other names people type, where Wikidata doesn't list them. */
export const ALSO = {
  Q17714: ["Steven Hawking"],
  Q720: ["Ghengis Khan"],
  Q35314: ["Kruschev"],
  Q211519: ["Emily Pankhurst"],
  Q48373: ["Dr Livingstone"],
  Q38370: ["Henry the 8th"],
  Q102527: ["Scott of the Antarctic"],
  Q7226: ["Joan of Ark"],
  Q4616: ["Marylin Monroe", "Marilyn Munroe"],
};

/** Descriptions, where Wikidata's is wrong, garbled or misses the point. */
export const DESCRIPTIONS = {
  Q7819975: "Hearts 1933–1946, and their manager 1951–1966 · Scottish footballer", // Tommy Walker
  Q78489: "Austrian Formula 1 driver and three-time world champion", // Niki Lauda
  Q158314: "Mother of Adolf Hitler",
  Q511943: "29th Ottoman Grand Vizier", // Pargalı Ibrahim Pasha
  Q784173: "Eldest son and heir of Louis XIV of France", // Louis, Grand Dauphin
  Q201510: "Castilian Basque sailor and explorer, who finished Magellan's voyage around the world", // Elcano
  Q57095: "German chess player and world champion", // Emanuel Lasker
  Q313333: "First emperor of Cao Wei", // Cao Pi
  Q520090: "Sultan of the Khwarazmian Empire", // Muhammad II of Khwarazm
  Q192958: "Neapolitan noble, composer and murderer", // Carlo Gesualdo
  Q1072396: "Great Khatun of the Mongol Empire", // Töregene Khatun
  Q273219: "Portuguese politician and neurosurgeon", // António Egas Moniz
  Q312763: "Last Nasrid ruler of Granada, known as Boabdil", // Muhammad XI of Granada
  Q192615: "French marshal and military theorist", // Ferdinand Foch
  Q228822: "American anthropologist and folklorist", // Ruth Benedict
  Q154594: "British painter and draughtsman", // Lucian Freud
  Q284180: "Scottish astronomer", // Williamina Fleming
  Q366022: "English footballer", // Roger Hunt
  Q4688112: "South Korean men's rights activist", // Sung Jae-gi
  Q20850503: "Russian mercenary leader and oligarch, former owner of the Wagner Group", // Yevgeny Prigozhin
  Q213820: "French mining engineer and executive, who developed a general theory of business administration", // Henri Fayol
  Q242170: "Austrian archduchess and princess of Saxe-Coburg and Gotha", // Princess Clotilde
  Q563069: "Scottish mathematician and leader of the Free Church of Scotland", // Thomas Chalmers
  Q933545: "British photographic experimenter", // Thomas Wedgwood
  Q44122: "Romani-French jazz guitarist", // Django Reinhardt
  Q231150: "Queen consort of Castile", // Catherine of Lancaster
  Q311793: "49th Imam of the Nizari Isma'ili Muslims", // Aga Khan IV
  Q238948: "Irish-born cook who carried typhoid to families in New York", // Typhoid Mary
  Q101430: "Pope from 1555 to 1559", // Paul IV
  Q547122: "British Catholic cardinal", // Keith O'Brien
  Q436869: "British Catholic archbishop", // Philip Tartaglia
  Q433136: "British poet and writer", // Mary Coleridge
  Q37610: "First prime minister of Israel", // David Ben-Gurion
  Q235903: "English Pre-Raphaelite painter", // Evelyn De Morgan
  Q61079: "Head of the House of Hanover from 1953 to 1987", // Prince Ernest Augustus
  Q71033: "Royal Prussian-born English polymath", // Samuel Hartlib
};
