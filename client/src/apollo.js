import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client/core'

const apiUrl = import.meta.env.VITE_API_URL
if (!apiUrl) throw new Error('VITE_API_URL environment variable is required')

const httpLink = new HttpLink({
  uri: apiUrl,
})

const cache = new InMemoryCache({
  typePolicies: {
    Geo: {
      keyFields: ['id'],
    },
    Trend: {
      keyFields: ['id'],
    },
  },
})

export const apolloClient = new ApolloClient({
  link: httpLink,
  cache,
  connectToDevTools: true,
})
