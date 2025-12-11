const { getProjects, getEnabledServices } = require("./db");
const { getStatus, defaultStatus } = require("./status");

async function getProjectsWithStatuses() {
  const projects = await getProjects();
  const services = await getEnabledServices();
  return projects.map((p) => ({
    ...p,
    services: services
      .filter((s) => s.project_id === p.id)
      .map((s) => ({ ...s, status: getStatus(s.id) || defaultStatus() })),
  }));
}

module.exports = { getProjectsWithStatuses };
