// Lingua di partenza: italiano.
// Parole che la ricerca ignora quando l'utente scrive in italiano.
//   stop = parole vuote, ignorate sempre.
//   weak = parole di contorno, ignorate se nella ricerca c'è almeno una parola "vera" di 4+ lettere.
window.BASE_LANG = {
  code: "it",
  stop: ["di","a","da","in","con","su","per","tra","fra","il","lo","la","i","gli","le","un","uno","una","e","o",
         "del","della","dei","delle","al","alla"],
  weak: ["voglio","vorrei","vuoi","vuole","volere","posso","puoi","potrei","potresti","devo","dovrei",
         "fare","faccio","andare","vado","vai","piu","molto","tanto","tanti","che","cosa","come",
         "quando","dove","sono","ho","mi","ti","ci","si","ne"]
};
