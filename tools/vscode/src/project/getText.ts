/** A text with the line ends hyway reads, whichever a Windows checkout gave the file. */
export const getText = (text: string): string => text.replaceAll("\r\n", "\n");
