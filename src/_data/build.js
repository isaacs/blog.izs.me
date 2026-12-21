import pkg from '../../package.json' with { type: 'json' }

export default {
  env: process.env.npm_command === 'start' ? 'dev' : 'production',
  package: pkg,
  release: `${pkg.name}@${pkg.version}`,
}
