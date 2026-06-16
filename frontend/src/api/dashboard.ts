import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000',
});

export const getOverview = () =>
  api.get('/metrics/overview');

export const getTopUsers = () =>
  api.get('/metrics/top-users');

export const getTopResources = () =>
  api.get('/metrics/top-resources');

export const getShardMetrics = () =>
  api.get('/metrics/shards');

export const getLeader = () =>
  api.get('/admin/leader');

export const getFailovers = () =>
  api.get('/metrics/failovers');