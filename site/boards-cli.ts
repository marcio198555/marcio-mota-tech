// The boards of the pages at build time: reads [{ kind, b, arrow, title }] and writes their pictures (tools/site.py).
import { readFileSync } from 'node:fs';
import { boardSvg, paperSvg } from './board';
import type { Drawn } from './board';

/** play: to tap. paper: to print. answer: with all numbers. stage1, stage2, ...: with the numbers of the first rounds only. */
const jobs = JSON.parse(readFileSync(0, 'utf8')) as { kind: string; b: Drawn; arrow?: string; title: string }[];
process.stdout.write(
  JSON.stringify(jobs.map((j) => (j.kind === 'play' ? boardSvg(j.b, j.arrow ?? '', j.title) : paperSvg(j.b, j.title, j.kind === 'answer' ? 99 : j.kind === 'paper' ? 0 : Number(j.kind.slice(5)))))),
);
