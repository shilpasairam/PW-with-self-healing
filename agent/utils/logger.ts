import chalk from 'chalk';

const prefix = chalk.bold.cyan('  [PW-Agent]');

export const logger = {
  step: (msg: string) => console.log(`\n${prefix} ${chalk.yellow('▶')} ${msg}`),
  success: (msg: string) => console.log(`${prefix} ${chalk.green('✔')} ${msg}`),
  warn: (msg: string) => console.log(`${prefix} ${chalk.yellow('⚠')} ${msg}`),
  error: (msg: string) => console.error(`${prefix} ${chalk.red('✖')} ${msg}`),
  info: (msg: string) => console.log(`${prefix} ${chalk.blue('ℹ')} ${msg}`),
  divider: () => console.log(chalk.gray('  ' + '─'.repeat(60))),
};
