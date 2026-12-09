# Managed Simple Data Exchanger

This repository contains the frontend code for the Managed Simple Data Exchanger written in React and Typescript.

The Managed Simple Data Exchanger application consists of

- [managed-simple-data-exchanger-frontend](https://github.com/eclipse-tractusx/managed-simple-data-exchanger-frontend)
- [managed-simple-data-exchanger-backend](https://github.com/eclipse-tractusx/managed-simple-data-exchanger-backend)

![Tag](https://img.shields.io/static/v1?label=&message=LeadingRepository&color=green&style=flat) The helm chart for installing the Managed Simple Data Exchanger is available in [managed-simple-data-exchanger](https://github.com/eclipse-tractusx/managed-simple-data-exchanger).

The Managed Simple Data Exchanger is designed to work with the [IAM](https://github.com/eclipse-tractusx/portal-iam).

Note: if you'd like to know more about what Managed Simple Data Exchanger contains and what the application does, then please checkout the [user-guide](https://github.com/eclipse-tractusx/managed-simple-data-exchanger-frontend/blob/main/docs/user-guide/README.md).

## Run locally

Here are the two ways to run the application locally on http://localhost:3000/

### Local build & run

    npm install
    npm run build
    npm start

### Against the SDE backend (FastAPI, `/api/v1`)

The branch `feature/sde-backend-v1` moves the frontend to the new multi-tenant SDE backend ([ARENA2036/sde-backend](https://github.com/ARENA2036/sde-backend)); progress and the old-to-new endpoint map are in [docs/sde-backend-v1.md](docs/sde-backend-v1.md).

Whole MVP on one machine, with the backend's connector stub as both companies' EDC and DTR:

1. In `sde-backend`: `docker compose -f local/docker-compose.yml --profile app up -d --build`, then `bash local/seed.sh` (Bruno CLI: `npm i -g @usebruno/cli`). This registers Provider Test GmbH and Consumer Test GmbH, the SerialPart model and two policies.
2. Here: `npm install`, then `npm run start:local`. It serves [local/env-config.local.js](local/env-config.local.js) as `/env-config.js` (API `http://localhost:8000/api/v1`, Keycloak `http://localhost:8080`, realm `CX-Central`, client `sde-e2e`); `public/env-config.js` stays untouched.
3. Open `http://localhost:3000` and log in as `provider-user` (publish data, policies, history, contracts) or `consumer-user` (find "Provider", fetch its offers), password `changeme`. Use a private window for the second user.

In a deployment the container's `env.sh` writes `env-config.js` from the environment variables `REACT_APP_API_URL`, `REACT_APP_KEYCLOAK_URL`, `REACT_APP_KEYCLOAK_REALM`, `REACT_APP_CLIENT_ID`, `REACT_APP_FILESIZE` and `REACT_APP_EMC_URL` (EMC, where companies without a connector deploy one; optional).

### Running the image 

    export IMAGE=tractusx/managed-simple-data-exchanger-frontend:latest
    docker pull $IMAGE
    docker run --rm -d -p 3001:8080 --name sdefrontend $IMAGE

## License

Distributed under the Apache 2.0 License.
See [LICENSE](./LICENSE) for more information.

## Notice for Docker image

Bellow you can find the information regarding Docker Notice for this application.

  - [Managed-simple-data-exchanger](DOCKER_NOTICE.md)