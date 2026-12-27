// Typographie française : pas de signe double ni de guillemet rejeté seul en début de ligne.
export const insecables = html => html.replace(/ ([:;?!»])(?=[\s<.,]|$)/g, '\u00a0$1').replace(/« /g, '«\u00a0');
