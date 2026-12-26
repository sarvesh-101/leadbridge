import { config } from "../config";
import { logger } from "../utils/logger";

/**
 * Omnidimension Agents API service.
 * Manage AI voice agents: create, list, update, delete.
 *
 * Docs: https://docs.omnidim.io/docs/api-reference
 */

const OMNIDIM_BASE = config.OMNIDIM_BASE_URL;

const headers = {
  Authorization: `Bearer ${config.OMNIDIM_API_KEY}`,
  "Content-Type": "application/json",
};

export interface OmnidimAgent {
  id: number;
  name: string;
  status?: string;
  // Additional fields returned by GET /agents
  welcome_message?: string;
  voice?: Record<string, unknown>;
  model?: Record<string, unknown>;
  transcriber?: Record<string, unknown>;
  languages?: string[];
  createdAt?: string;
}

/**
 * Default greeting when the caller does not supply one. A missing welcome
 * message makes an outbound agent stay silent after the callee picks up.
 */
export const DEFAULT_WELCOME_MESSAGE =
  "Hello, this is Riya, an AI assistant calling about your property enquiry. Is this a good time for two minutes?";

/**
 * Fields the post-call webhook must extract. The call webhook handler reads
 * these keys (budget, location, ..., booking_requested, booking_date,
 * booking_time, call_outcome) to update the lead and create bookings.
 */
export const QUALIFICATION_EXTRACTED_VARIABLES = [
  { key: "budget", description: "The caller's budget for the property, exactly as stated (e.g. '80 lakh', '1.2 crore'). 'Not specified' if never mentioned." },
  { key: "location", description: "The area, suburb or locality the caller wants to buy in. 'Not specified' if never mentioned." },
  { key: "timeline", description: "When the caller plans to buy, e.g. 'immediately', 'within 3 months', 'next year'. 'Not specified' if never mentioned." },
  { key: "property_type", description: "The kind of property the caller wants: flat, villa, plot or commercial. 'Not specified' if never mentioned." },
  { key: "bedrooms", description: "The configuration the caller wants, e.g. '1 BHK', '2 BHK', '3 BHK'. 'Not specified' if never mentioned." },
  { key: "booking_requested", description: "Return exactly 'true' if the caller agreed to a site visit or a meeting with the team, otherwise 'false'." },
  { key: "booking_date", description: "The date the caller agreed for the site visit or meeting, in ISO format YYYY-MM-DD. Empty string if no date was agreed." },
  { key: "booking_time", description: "The time the caller agreed for the site visit or meeting, e.g. '11:00 AM'. Empty string if no time was agreed." },
  { key: "property_address", description: "The project, building or office location mentioned for the visit, if any. Empty string if none." },
  { key: "sentiment", description: "The caller's overall sentiment or interest: 'positive', 'neutral' or 'negative'." },
  { key: "qualified", description: "Return exactly 'true' if the caller shared a real requirement with budget and timeline, otherwise 'false'." },
  { key: "call_outcome", description: "One of: 'booked' (visit or meeting agreed), 'faq-only' (interested and qualified but no booking), 'not-interested', 'callback-requested', 'wrong-number'." },
  { key: "language", description: "The language the caller spoke mostly: 'hinglish', 'hindi' or 'english'." },
];

export interface CreateAgentParams {
  name: string;
  welcomeMessage?: string;
  language?: string;
  /** Full agent language list (Omnidim dashboard display names). Overrides `language` when set. */
  languages?: string[];
  /** E.164 number — live call transfer when the prospect asks for a human (Omnidim `transfer` config). */
  transferToNumber?: string;
  voiceProvider?: string;
  voiceId?: string;
  modelProvider?: string;
  modelName?: string;
  temperature?: number;
  systemPrompt?: string;
  webhookUrl?: string;
}

/**
 * List all agents for the authenticated account.
 */
export async function listAgents(): Promise<OmnidimAgent[]> {
  try {
    const response = await fetch(`${OMNIDIM_BASE}/agents`, { headers });

    if (!response.ok) {
      throw new Error(`Omnidimension API error ${response.status}: ${await response.text()}`);
    }

    const data = await response.json() as { agents?: OmnidimAgent[]; bots?: OmnidimAgent[] };
    // Omnidimension API returns { bots: [...] } not { agents: [...] }
    return data.bots || data.agents || [];
  } catch (error: any) {
    logger.error({ err: error.message }, "Failed to list Omnidimension agents");
    throw new Error(`Failed to list agents: ${error.message}`);
  }
}

/**
 * Create a new AI voice agent.
 * Returns the created agent with its ID.
 */
export async function createAgent(params: CreateAgentParams): Promise<OmnidimAgent> {
  const body: Record<string, unknown> = {
    name: params.name,
    // These agents place outbound lead calls. OmniDimension defaults to
    // "Incoming" (an agent that answers calls), and an outbound call dialled
    // with an Incoming agent connects but the agent never speaks.
    call_type: "Outgoing",
  };

  body.welcome_message = params.welcomeMessage?.trim() || DEFAULT_WELCOME_MESSAGE;
  body.is_welcome_message_dynamic = false;
  // Omnidim `languages`: display-name strings exactly as in their dashboard picker;
  // unrecognized names are silently skipped by their API.
  if (params.languages?.length) {
    body.languages = params.languages;
  } else if (params.language) {
    body.languages = [params.language, "English"];
  }

  // Conditional live call transfer — fires when transfer_condition matches.
  // Omnidim transfer schema: { enabled, transfer_options: [{ number (E.164, required),
  // type: "static"|"dynamic", backup_numbers?, transfer_condition (required), transfer_message (required) }] }
  if (params.transferToNumber) {
    body.transfer = {
      enabled: true,
      transfer_options: [
        {
          number: params.transferToNumber,
          type: "static",
          transfer_condition:
            "Transfer whenever the caller explicitly asks to speak with a human agent, the broker, or the owner, or says they do not want to talk to an AI. Also transfer when the caller is a highly interested hot lead who qualifies (clear budget, timeline, and property requirement) and asks for immediate human assistance.",
          transfer_message:
            "Sure, I am connecting you to our team member right away. Please stay on the line while I transfer this call.",
        },
      ],
    };
  }

  // Voice configuration — our Omnidim org rejects eleven_labs, so cartesia is the default.
  const voiceProvider = params.voiceProvider || "cartesia";
  body.voice = {
    provider: voiceProvider,
    voice_id:
      params.voiceId ||
      (voiceProvider === "cartesia"
        ? config.DEFAULT_OMNIDIM_VOICE_ID
        : config.DEFAULT_ELEVENLABS_VOICE_ID),
    speech_speed: 1.0,
  };

  // LLM configuration
  body.model = {
    provider: params.modelProvider || "openai",
    model: params.modelName || "gpt-4o-mini",
    temperature: params.temperature ?? 0.7,
  };

  // System prompt / context — Omnidimension requires this field.
  // VOICEMAIL GUIDANCE (2026-09-30): Omnidim confirmed voicemail detection is a
  // platform feature (enabled on their Early Deployers plan and above). The
  // post-detection BEHAVIOUR is driven by the prompt — every agent now gets the
  // same short-message-then-end rule so prospects never get rambling voicemails.
  const voicemailGuidance =
    "\n\nVOICEMAIL BEHAVIOUR: If you reach a voicemail, wait for the greeting tone, then leave ONE brief message: your first name, the broker's business name, and a polite request to call back. Do not explain the whole offer on voicemail. After the message, say thank you and end the call.";
  body.context_breakdown = [
    {
      title: "Instructions",
      body:
        (params.systemPrompt ||
          "You are a friendly real estate AI assistant. Help prospects with their property inquiries, qualify their needs (budget, location, timeline), and schedule site visits.") +
        voicemailGuidance,
    },
  ];

  // Post-call webhook. OmniDimension ignores a webhook action without
  // `enabled: true`, so the old shape ({ webhook: { url } }) created agents
  // with NO post-call config and call-end events never reached us.
  if (params.webhookUrl) {
    body.post_call_actions = {
      webhook: {
        enabled: true,
        url: params.webhookUrl,
        include: ["summary", "extracted_variables", "fullConversation", "sentiment"],
        extracted_variables: QUALIFICATION_EXTRACTED_VARIABLES,
        trigger_call_statuses: ["completed", "failed", "no-answer", "busy"],
      },
    };
  }

  try {
    const response = await fetch(`${OMNIDIM_BASE}/agents/create`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`Omnidimension API error ${response.status}: ${await response.text()}`);
    }

    const data = await response.json() as OmnidimAgent;
    logger.info({ agentId: data.id, name: data.name }, "Omnidimension agent created");
    return data;
  } catch (error: any) {
    logger.error({ err: error.message, name: params.name }, "Failed to create Omnidimension agent");
    throw new Error(`Failed to create agent: ${error.message}`);
  }
}

/**
 * Get a single agent by ID.
 */
export async function getAgent(agentId: number): Promise<OmnidimAgent | null> {
  try {
    const response = await fetch(`${OMNIDIM_BASE}/agents/${agentId}`, { headers });

    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Omnidimension API error ${response.status}: ${await response.text()}`);

    return await response.json() as OmnidimAgent;
  } catch (error: any) {
    logger.error({ agentId, err: error.message }, "Failed to get Omnidimension agent");
    return null;
  }
}

/**
 * Delete an agent by ID.
 */
export async function deleteAgent(agentId: number): Promise<boolean> {
  try {
    const response = await fetch(`${OMNIDIM_BASE}/agents/${agentId}`, {
      method: "DELETE",
      headers,
    });

    if (response.status === 404) return false;
    if (!response.ok) throw new Error(`Omnidimension API error ${response.status}: ${await response.text()}`);

    logger.info({ agentId }, "Omnidimension agent deleted");
    return true;
  } catch (error: any) {
    logger.error({ agentId, err: error.message }, "Failed to delete Omnidimension agent");
    return false;
  }
}
