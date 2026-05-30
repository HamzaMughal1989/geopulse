import { ApolloServer } from 'apollo-server';
import { connectDB } from './src/db.js';
import { typeDefs } from './src/graphql/typeDefs.js';
import { resolvers } from './src/graphql/resolvers.js';
import { createLoaders } from './src/graphql/loaders.js';

const PORT = process.env.PORT || 4000;

async function bootstrap() {
  await connectDB();

  const server = new ApolloServer({
    typeDefs,
    resolvers,

    /**
     * context() is called once per request — not once at startup.
     * This is where per-request state lives: auth, DataLoaders, request ID.
     *
     * DataLoaders MUST be instantiated per-request (createLoaders() here, not
     * outside). A loader created once at startup would cache forever and serve
     * stale data to all users. Think of it as a request-scoped DI container —
     * analogous to AddScoped<> in ASP.NET Core's DI.
     */
    context: ({ req }) => ({
      loaders: createLoaders(),
      // future: authUser: verifyToken(req.headers.authorization)
    }),

    // Apollo Server 3 introspection + playground are on by default in dev.
    // Disable in production:
    introspection: process.env.NODE_ENV !== 'production',
  });

  const { url } = await server.listen({ port: PORT });
  console.log(`[apollo] server ready at ${url}`);
  console.log(`[apollo] sandbox: ${url}graphql`);
}

bootstrap().catch((err) => {
  console.error('[bootstrap] fatal:', err);
  process.exit(1);
});
