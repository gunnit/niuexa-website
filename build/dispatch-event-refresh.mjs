// A push made with GITHUB_TOKEN does not trigger the production workflow.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const workflow = 'github-pages.yml';
const isRefresh = ({author, subject}) => author === 'github-actions[bot]' &&
  /^Refresh SIGNALS event pages for \d{4}-\d{2}-\d{2}$/.test(subject);

export function refreshDispatch(commit, runs, jobsFor) {
  if (!isRefresh(commit)) return null;
  const {head, parent} = commit;
  const production = runs.filter(r => ['push', 'workflow_dispatch'].includes(r.event));
  if (production.some(r => r.headSha === head && r.status !== 'completed')) return null;

  // A green workflow may have skipped the actual Cloudflare upload. Compare
  // against the most recent real deploy, including any failed nights in the diff.
  const live = production.find(r => {
    if (r.conclusion !== 'success') return false;
    const jobs = jobsFor(r.databaseId);
    return jobs.some(j => j.name === 'deploy' && j.conclusion === 'success') &&
      jobs.some(j => j.name === 'cloudflare' && j.conclusion === 'success' &&
        j.steps?.some(s => s.name === 'Deploy to Cloudflare' && s.conclusion === 'success'));
  });
  if (live?.headSha === head) return null;

  const args = ['workflow', 'run', workflow, '--ref', 'master'];
  // Without deployment history limit notifications to this refresh. A root
  // commit has no comparison point, so deploy it with the default skip mode.
  const before = live?.headSha || parent;
  if (before) args.push('-f', 'indexnow_mode=changed', '-f', 'indexnow_before=' + before);
  args.push('-f', 'indexnow_expected=' + head);
  return args;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (command, ...args) => execFileSync(command, args, {encoding: 'utf8'}).trim();
  const [head, parents, author, subject] = read('git', 'log', '-1', '--format=%H%x00%P%x00%an%x00%s', 'origin/master').split('\0');
  const commit = {head, parent: parents.split(' ')[0], author, subject};
  if (isRefresh(commit)) {
    const runs = JSON.parse(read('gh', 'run', 'list', '--workflow', workflow, '--branch', 'master',
      '--limit', '100', '--json', 'databaseId,event,headSha,status,conclusion,updatedAt'));
    runs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const args = refreshDispatch(commit, runs, id => JSON.parse(read('gh', 'run', 'view', String(id), '--json', 'jobs')).jobs);
    if (args) {
      console.log('Deploying event refresh:', ...args);
      execFileSync('gh', args, {stdio: 'inherit'});
    } else console.log('Event refresh already deployed or in progress:', head);
  } else console.log('No event refresh to deploy:', head);
}
