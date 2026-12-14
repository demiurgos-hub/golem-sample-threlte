<script lang="ts">
  import { GolemProvider } from 'golem-threlte'
  import { fetchRealtimeConfig, connectPlanFromRealtimeConfig } from 'golem-engine'
  import { golemAdapter } from './threlte/GolemThrelte'
  import { createClient } from './protocol/client.js'
  import Foundry from './Foundry.svelte'

  const config = {
    createClient,
    connectionOptions: async () =>
      connectPlanFromRealtimeConfig(await fetchRealtimeConfig('/api/realtime-config')),
    reconnectBaseDelay: 700,
    maxReconnectAttempts: 4,
  }
</script>

<GolemProvider adapter={golemAdapter} source={{ kind: 'owned', config }}>
  <Foundry />
</GolemProvider>
