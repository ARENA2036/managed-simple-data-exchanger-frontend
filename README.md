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

The branch `feature/sde-backend-v1` moves the frontend to the new multi-tenant SDE backend ([ARENA2036/sde-backend](https://github.com/ARENA2036/sde-backend)); progress and the old-to-new endpoint map are in [docs/sde-backend-v1.md](docs/sde-backend-v1.md). With that backend's local setup (`make up`, `make dev`), set in `public/env-config.js`:

    REACT_APP_API_URL: 'http://localhost:8000/api/v1',
    REACT_APP_KEYCLOAK_URL: 'http://localhost:8080',
    REACT_APP_KEYCLOAK_REALM: 'CX-Central',
    REACT_APP_CLIENT_ID: 'sde-e2e',

and log in as `provider-user` / `changeme`.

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