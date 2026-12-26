/**
 * Author: Mohammad Aminul Islam
 * File: ai.js
 * Purpose: AutoCyber configuration or application behavior.
 */
/* AutoCyber AI Assistant — local rule-based messenger (no API/server). */
(() => {
  'use strict';

  const PAGE_INFO = {
    home: {
      name: 'AutoCyber Home',
      welcome: 'Welcome to AutoCyber. I can help you explore the platform and its Web, Cloud, Security and Marketing capabilities. What would you like to know?',
      suggestions: ['Explore the platform', 'What can AutoCyber do?', 'How do I get started?']
    },
    web: {
      name: 'Web Engineering',
      welcome: 'Welcome to Web Engineering. I can guide you through the web tools, deployment workflow, edge delivery and the available simulators. What are you working on?',
      suggestions: ['Explain the deployment workflow', 'Help with web tools', 'What is edge delivery?']
    },
    cloud: {
      name: 'Cloud Infrastructure',
      welcome: 'Welcome to Cloud Infrastructure. I can help explain orchestration, regional clusters, scaling and failover features shown in this workspace. What do you need help with?',
      suggestions: ['Explain cloud orchestration', 'How does autoscaling work?', 'Tell me about failover']
    },
    security: {
      name: 'Zero-Trust Security',
      welcome: 'Welcome to Security. I can explain the security modules, zero-trust concepts, threat monitoring and the demonstrations in this section. What would you like to explore?',
      suggestions: ['Explain zero-trust security', 'What does the AI DDoS Shield do?', 'Help me understand the threat feed']
    },
    marketing: {
      name: 'Growth & Marketing',
      welcome: 'Welcome to Growth & Marketing. I can help explain the analytics, campaign tools, ROI estimates and marketing demonstrations on this page. What are you looking for?',
      suggestions: ['Explain the ROI calculator', 'How do campaign boosts work?', 'Help with marketing analytics']
    },
    about: {
      name: 'About AutoCyber',
      welcome: 'Welcome. I can tell you about AutoCyber, its platform structure and its Web, Cloud, Security and Marketing capabilities. What would you like to know?',
      suggestions: ['What is AutoCyber?', 'What are the four platform pillars?', 'How can I contact the team?']
    }
  };

  const RULES = [
    { re: /\b(hello|hi|hey|good morning|good afternoon|good evening)\b/i, answer: 'Hello! I’m the AutoCyber local assistant. I can help you explore the platform and its tools. What would you like to know?' },
    { re: /\b(thank(s| you)?|thx)\b/i, answer: 'You’re welcome. If you have another question about AutoCyber, just send it here.' },
    { re: /\b(what can you do|help|capabilities|support)\b/i, answer: 'I can answer common questions about AutoCyber, explain its Web, Cloud, Security and Marketing workspaces, and guide you to the relevant tools. Ask a specific question or choose one of the suggested topics.' },
    { re: /\b(contact|email|phone|request briefing|sales|team)\b/i, answer: 'For an official enquiry, use the Request Briefing/contact area on the About page. This local chat does not send messages to the AutoCyber team.' },
    { re: /\b(pricing|price|subscription|commercial details)\b/i, answer: 'I don’t have verified pricing or subscription information in this local assistant. Please use the official AutoCyber contact or briefing channel for current commercial details.' },
    { re: /\b(api|live ai|external service|server connection)\b/i, answer: 'This chat runs locally in your browser using predefined JavaScript responses and keyword matching. It is not connected to a live AI model, external service, or support agent.' },
    { re: /\b(who are you|your name|are you ai)\b/i, answer: 'I’m AutoCyber’s local platform assistant. I use a curated knowledge base and page-aware guidance to help you explore the site.' }
  ];


  // Curated local support knowledge base: 100 common questions across six categories.
  const KNOWLEDGE_BASE = [
    {
        "category": "Platform",
        "question": "What is AutoCyber?",
        "keywords": [
            "autocyber platform overview"
        ],
        "answer": "AutoCyber is presented as an integrated technology platform covering Web Engineering, Cloud Orchestration, Security Operations, and Growth & Marketing. Use the sidebar to explore each workspace."
    },
    {
        "category": "Platform",
        "question": "What services does AutoCyber provide?",
        "keywords": [
            "services capabilities pillars"
        ],
        "answer": "The platform brings together website engineering tools, cloud infrastructure planning, security demonstrations, and marketing analytics. Available tools are shown in their respective workspaces."
    },
    {
        "category": "Platform",
        "question": "How do I get started?",
        "keywords": [
            "getting started first use begin"
        ],
        "answer": "Start with the Home workspace, then choose Web, Cloud, Security, or Marketing from the sidebar. Open a tool, review its instructions, and use the available controls."
    },
    {
        "category": "Platform",
        "question": "How do I navigate AutoCyber?",
        "keywords": [
            "navigate navigation sidebar pages"
        ],
        "answer": "Use the sidebar to switch between Home, Web, Cloud, Security, Marketing, and About. The AutoCyber Assistant can explain the tools on the current page."
    },
    {
        "category": "Platform",
        "question": "What are the four platform workspaces?",
        "keywords": [
            "four workspaces sections pillars"
        ],
        "answer": "The four main workspaces are Web Engineering, Cloud Orchestration, Security Operations, and Growth & Marketing."
    },
    {
        "category": "Platform",
        "question": "Is AutoCyber a live production platform?",
        "keywords": [
            "live production real system demo"
        ],
        "answer": "Some sections are interactive demonstrations or simulations. Check each tool's labels and explanatory text before treating an output as a live production result."
    },
    {
        "category": "Platform",
        "question": "Does the assistant use live AI?",
        "keywords": [
            "assistant live ai api model"
        ],
        "answer": "This chat uses predefined local JavaScript responses and does not connect to a live AI model or external AI API."
    },
    {
        "category": "Platform",
        "question": "Can I use AutoCyber without an account?",
        "keywords": [
            "account login sign in registration"
        ],
        "answer": "The current site experience presents its tools directly in the browser. If a particular deployment requires authentication, follow the instructions provided by that deployment."
    },
    {
        "category": "Platform",
        "question": "Where can I request a briefing?",
        "keywords": [
            "request briefing contact enquiry"
        ],
        "answer": "Open the About workspace and use the Request Briefing form for an official enquiry. This local assistant itself does not send messages to the team."
    },
    {
        "category": "Platform",
        "question": "How can I contact the AutoCyber team?",
        "keywords": [
            "contact team email sales"
        ],
        "answer": "Use the Request Briefing/contact form in the About workspace. The assistant cannot confirm delivery or provide unlisted contact details."
    },
    {
        "category": "Platform",
        "question": "Is AutoCyber suitable for enterprises?",
        "keywords": [
            "enterprise business organization scale"
        ],
        "answer": "AutoCyber's workspaces cover enterprise-oriented topics such as infrastructure planning, security controls, technical analysis, and growth measurement. Suitability depends on your requirements and implementation."
    },
    {
        "category": "Platform",
        "question": "What does simulation mode mean?",
        "keywords": [
            "simulation mode demonstration data"
        ],
        "answer": "Simulation mode means the displayed activity or metrics are illustrative and do not necessarily represent live infrastructure, campaigns, or security events."
    },
    {
        "category": "Web Engineering",
        "question": "What is the Web Engineering workspace?",
        "keywords": [
            "web engineering workspace"
        ],
        "answer": "It brings together website analysis and web engineering demonstrations, including quality, performance, SEO, accessibility, and deployment-related tools."
    },
    {
        "category": "Web Engineering",
        "question": "What does Website Analyzer do?",
        "keywords": [
            "website analyzer audit scan"
        ],
        "answer": "Website Analyzer provides a website quality analysis workflow. Check its mode label and report notes to understand whether results are live checks or demonstration output."
    },
    {
        "category": "Web Engineering",
        "question": "How do I use Website Analyzer?",
        "keywords": [
            "use website analyzer url"
        ],
        "answer": "Open Web, find Website Analyzer, enter a public website URL or provide source input as supported, then run the analysis and review the report."
    },
    {
        "category": "Web Engineering",
        "question": "Does Website Analyzer scan the live website?",
        "keywords": [
            "live scan external fetch demo mode"
        ],
        "answer": "A demonstration mode may generate sample results without fetching the live site. Read the analyzer's mode notice before interpreting its findings."
    },
    {
        "category": "Web Engineering",
        "question": "Why did my website URL fail?",
        "keywords": [
            "url failed cors error website"
        ],
        "answer": "A browser-based request may be blocked by cross-origin restrictions or the target site's security policy. Use the alternative source input if available, or review the tool's stated limitations."
    },
    {
        "category": "Web Engineering",
        "question": "What is Core Web Vitals?",
        "keywords": [
            "core web vitals cwv"
        ],
        "answer": "Core Web Vitals are Google's user-experience metrics focused on loading performance, responsiveness, and visual stability. The key metrics are LCP, INP, and CLS."
    },
    {
        "category": "Web Engineering",
        "question": "What is LCP?",
        "keywords": [
            "lcp largest contentful paint"
        ],
        "answer": "Largest Contentful Paint measures when the largest visible content element is rendered. It helps assess perceived loading performance."
    },
    {
        "category": "Web Engineering",
        "question": "What is INP?",
        "keywords": [
            "inp interaction to next paint"
        ],
        "answer": "Interaction to Next Paint measures responsiveness by observing the latency of user interactions throughout a page visit."
    },
    {
        "category": "Web Engineering",
        "question": "What is CLS?",
        "keywords": [
            "cls cumulative layout shift"
        ],
        "answer": "Cumulative Layout Shift measures unexpected visual movement of page content. Lower CLS indicates a more stable layout."
    },
    {
        "category": "Web Engineering",
        "question": "What is SEO analysis?",
        "keywords": [
            "seo analyzer search optimization"
        ],
        "answer": "SEO analysis reviews technical and on-page signals that can affect search discovery, such as metadata, headings, indexability, and structured data."
    },
    {
        "category": "Web Engineering",
        "question": "What is a robots.txt file?",
        "keywords": [
            "robots txt crawler"
        ],
        "answer": "robots.txt is a file that gives compliant crawlers instructions about which paths they may or may not request. It is not an access-control mechanism."
    },
    {
        "category": "Web Engineering",
        "question": "What is a sitemap?",
        "keywords": [
            "sitemap xml search engine"
        ],
        "answer": "An XML sitemap lists important URLs that site owners want search engines to discover. It does not guarantee indexing."
    },
    {
        "category": "Web Engineering",
        "question": "What is schema markup?",
        "keywords": [
            "schema structured data markup"
        ],
        "answer": "Schema markup is structured data that helps search engines interpret page entities and content. Validate its syntax and ensure it matches visible page content."
    },
    {
        "category": "Web Engineering",
        "question": "What is an HTTP header analyzer?",
        "keywords": [
            "http headers response header"
        ],
        "answer": "An HTTP header analyzer reviews response metadata such as caching, content type, transport security, and browser security policies."
    },
    {
        "category": "Web Engineering",
        "question": "What is an accessibility checker?",
        "keywords": [
            "accessibility wcag checker"
        ],
        "answer": "An accessibility checker looks for potential barriers such as missing labels, contrast issues, and semantic problems. Automated checks cannot identify every accessibility issue."
    },
    {
        "category": "Web Engineering",
        "question": "What is responsive design testing?",
        "keywords": [
            "responsive mobile design checker"
        ],
        "answer": "Responsive design testing checks how a layout adapts to different viewport sizes and input methods. Review narrow mobile, tablet, and desktop widths."
    },
    {
        "category": "Web Engineering",
        "question": "What is edge delivery?",
        "keywords": [
            "edge delivery cdn points of presence"
        ],
        "answer": "Edge delivery serves content from geographically distributed locations closer to visitors, which can reduce latency when configured appropriately."
    },
    {
        "category": "Web Engineering",
        "question": "What is an edge deployment workflow?",
        "keywords": [
            "edge deployment workflow"
        ],
        "answer": "An edge deployment workflow typically builds an application, validates its assets, publishes them to edge infrastructure, and verifies availability."
    },
    {
        "category": "Web Engineering",
        "question": "Can I export an analysis report?",
        "keywords": [
            "export download pdf json report"
        ],
        "answer": "If export controls are available, use them to download the report as PDF or JSON. PDF is convenient for reading; JSON retains structured data."
    },
    {
        "category": "Web Engineering",
        "question": "How should I use an exported website report with AI?",
        "keywords": [
            "report chatgpt gemini claude prompt"
        ],
        "answer": "Download the PDF or JSON report, attach it to your preferred AI platform, and provide a clear prompt asking it to distinguish evidence from assumptions and prioritize recommendations."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is Cloud Orchestration?",
        "keywords": [
            "cloud orchestration definition"
        ],
        "answer": "Cloud orchestration coordinates infrastructure resources and operational tasks, such as provisioning, configuration, deployment, scaling, and recovery."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is the Cloud workspace for?",
        "keywords": [
            "cloud workspace infrastructure"
        ],
        "answer": "The Cloud workspace presents infrastructure planning and orchestration concepts, including regional clusters, capacity, scaling, and failover demonstrations."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is a regional cluster?",
        "keywords": [
            "regional cluster cloud region"
        ],
        "answer": "A regional cluster is a group of compute or platform resources deployed within a cloud region to provide capacity and service availability."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is multi-region deployment?",
        "keywords": [
            "multi region deployment geography"
        ],
        "answer": "Multi-region deployment distributes workloads across more than one geographic cloud region. It can improve resilience, but requires deliberate data, routing, and failover design."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is autoscaling?",
        "keywords": [
            "autoscaling auto scaling scale"
        ],
        "answer": "Autoscaling adjusts compute capacity in response to defined signals such as utilization, request rate, or queue depth."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is failover?",
        "keywords": [
            "failover disaster recovery"
        ],
        "answer": "Failover shifts service to a healthy standby or alternate resource when the primary resource becomes unavailable. Test failover procedures before relying on them."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is a cloud cost estimator?",
        "keywords": [
            "cloud cost estimator pricing"
        ],
        "answer": "A cloud cost estimator models expected infrastructure charges from assumptions such as compute, storage, networking, and usage. Actual bills depend on provider pricing and workload behavior."
    },
    {
        "category": "Cloud Orchestration",
        "question": "How do I estimate infrastructure costs?",
        "keywords": [
            "estimate infrastructure costs"
        ],
        "answer": "Identify compute size and hours, storage capacity, data transfer, managed services, and regional pricing. Enter those assumptions into the Cloud Cost Estimator if available."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is an infrastructure planner?",
        "keywords": [
            "infrastructure planner architecture"
        ],
        "answer": "An infrastructure planner helps outline required resources and architecture components based on workload, availability, performance, and budget assumptions."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is a deployment blueprint?",
        "keywords": [
            "deployment blueprint architecture plan"
        ],
        "answer": "A deployment blueprint documents the target architecture, components, dependencies, configuration, and rollout sequence for an environment."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is Docker?",
        "keywords": [
            "docker container"
        ],
        "answer": "Docker is a platform and toolset for building and running applications in containers, which package software with its dependencies."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is a Dockerfile builder?",
        "keywords": [
            "dockerfile builder image"
        ],
        "answer": "A Dockerfile defines instructions for building a container image, including its base image, dependencies, files, and startup command."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is Kubernetes?",
        "keywords": [
            "kubernetes k8s orchestration"
        ],
        "answer": "Kubernetes is a container orchestration platform for deploying, scaling, and managing containerized applications."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is a Kubernetes YAML generator?",
        "keywords": [
            "kubernetes yaml manifest generator"
        ],
        "answer": "A Kubernetes YAML generator helps draft resource manifests such as Deployments and Services. Review generated configuration, security context, resource limits, and namespaces before applying it."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is a subnet calculator?",
        "keywords": [
            "subnet calculator cidr network"
        ],
        "answer": "A subnet calculator helps determine network ranges, address capacity, and subnet boundaries from an IP address and prefix length."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is cloud readiness?",
        "keywords": [
            "cloud readiness assessment migration"
        ],
        "answer": "Cloud readiness assessment reviews application architecture, dependencies, security, operations, and cost considerations before migration."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is capacity planning?",
        "keywords": [
            "capacity planner resources demand"
        ],
        "answer": "Capacity planning estimates the compute, memory, storage, and network resources required to meet expected workload demand and growth."
    },
    {
        "category": "Cloud Orchestration",
        "question": "What is a VPC?",
        "keywords": [
            "vpc virtual private cloud"
        ],
        "answer": "A Virtual Private Cloud is a logically isolated network environment in a public cloud where you configure subnets, routing, and network controls."
    },
    {
        "category": "Security Operations",
        "question": "What is the Security Operations workspace?",
        "keywords": [
            "security operations workspace"
        ],
        "answer": "The Security workspace presents security posture, defensive modules, and illustrative mitigated-event activity. Review simulation labels before treating displayed events as real incidents."
    },
    {
        "category": "Security Operations",
        "question": "What is zero-trust security?",
        "keywords": [
            "zero trust security model"
        ],
        "answer": "Zero trust is a security approach that avoids implicit trust and continuously evaluates access based on identity, device, context, and policy."
    },
    {
        "category": "Security Operations",
        "question": "What does AI DDoS Shield mean?",
        "keywords": [
            "ai ddos shield denial service"
        ],
        "answer": "A DDoS protection service aims to detect and mitigate distributed denial-of-service traffic so legitimate users can continue accessing a service."
    },
    {
        "category": "Security Operations",
        "question": "What is a DDoS attack?",
        "keywords": [
            "ddos distributed denial service"
        ],
        "answer": "A distributed denial-of-service attack attempts to overwhelm a service or network with traffic from multiple sources, reducing availability."
    },
    {
        "category": "Security Operations",
        "question": "What is Zero-Trust IAM?",
        "keywords": [
            "iam identity access management"
        ],
        "answer": "Identity and Access Management controls who can access resources and what actions they can perform. Zero-trust principles add continuous verification and least-privilege access."
    },
    {
        "category": "Security Operations",
        "question": "What is mTLS?",
        "keywords": [
            "mtls mutual tls"
        ],
        "answer": "Mutual TLS authenticates both ends of a connection using certificates, rather than authenticating only the server."
    },
    {
        "category": "Security Operations",
        "question": "What is WAF?",
        "keywords": [
            "waf web application firewall"
        ],
        "answer": "A Web Application Firewall filters and monitors HTTP traffic to help protect web applications from common application-layer attacks."
    },
    {
        "category": "Security Operations",
        "question": "What is bot mitigation?",
        "keywords": [
            "bot mitigation automated traffic"
        ],
        "answer": "Bot mitigation identifies and manages automated traffic using signals such as behavior, reputation, and request patterns. False positives should be monitored."
    },
    {
        "category": "Security Operations",
        "question": "What is a post-quantum vault?",
        "keywords": [
            "post quantum cryptography vault"
        ],
        "answer": "A post-quantum cryptography design uses algorithms intended to resist attacks from future large-scale quantum computers. Verify the specific algorithm and implementation before relying on a claim."
    },
    {
        "category": "Security Operations",
        "question": "What is TLS 1.3?",
        "keywords": [
            "tls 1.3 transport layer security"
        ],
        "answer": "TLS 1.3 is a modern version of Transport Layer Security that protects data in transit and streamlines the handshake compared with earlier versions."
    },
    {
        "category": "Security Operations",
        "question": "What is a security header?",
        "keywords": [
            "security headers http"
        ],
        "answer": "Security headers are HTTP response headers that instruct browsers to apply protections such as content restrictions, transport security, and framing controls."
    },
    {
        "category": "Security Operations",
        "question": "What is Content Security Policy?",
        "keywords": [
            "csp content security policy"
        ],
        "answer": "Content Security Policy is a browser security mechanism that restricts which sources can load scripts, styles, images, and other resources."
    },
    {
        "category": "Security Operations",
        "question": "What is a password strength analyzer?",
        "keywords": [
            "password strength analyzer"
        ],
        "answer": "A password strength analyzer estimates password resistance using factors such as length, predictability, and common patterns. Do not enter a real password into an untrusted tool."
    },
    {
        "category": "Security Operations",
        "question": "What is a hash generator?",
        "keywords": [
            "hash generator sha256"
        ],
        "answer": "A hash generator computes a fixed-length digest from input data. Hashes can support integrity checks, but a plain hash is not encryption."
    },
    {
        "category": "Security Operations",
        "question": "What is a file integrity checker?",
        "keywords": [
            "file integrity checker checksum"
        ],
        "answer": "A file integrity checker compares cryptographic hashes to help detect whether file contents have changed."
    },
    {
        "category": "Security Operations",
        "question": "What is a JWT?",
        "keywords": [
            "jwt json web token"
        ],
        "answer": "A JSON Web Token is a compact format for transmitting claims. Decoding a token does not validate its signature or prove that it is trustworthy."
    },
    {
        "category": "Security Operations",
        "question": "What is a vulnerability checklist?",
        "keywords": [
            "vulnerability checklist assessment"
        ],
        "answer": "A vulnerability checklist provides a structured set of areas to review. It is not a substitute for authorized testing or a complete security assessment."
    },
    {
        "category": "Security Operations",
        "question": "Are the threat-feed events real?",
        "keywords": [
            "threat feed real events demo"
        ],
        "answer": "The Security dashboard's threat stream is labeled demonstration data. Treat its IP addresses and event outcomes as illustrative, not as verified live incidents."
    },
    {
        "category": "Security Operations",
        "question": "What should I do with a security finding?",
        "keywords": [
            "security finding remediation fix"
        ],
        "answer": "Confirm the finding with evidence, assess its impact and exposure, prioritize remediation, apply a tested fix, and verify that the issue is resolved."
    },
    {
        "category": "Security Operations",
        "question": "Can AutoCyber perform penetration testing?",
        "keywords": [
            "penetration test pentest exploit"
        ],
        "answer": "Do not assume the dashboard performs a live penetration test. Use only explicitly authorized security testing tools and review the scope and limitations of each feature."
    },
    {
        "category": "Growth & Marketing",
        "question": "What is the Marketing workspace?",
        "keywords": [
            "marketing workspace growth"
        ],
        "answer": "The Marketing workspace presents growth and attribution concepts, including modeled acquisition spend, pipeline estimates, qualified leads, ROAS, and a conversion funnel."
    },
    {
        "category": "Growth & Marketing",
        "question": "What is the Predictive Growth & ROI Simulator?",
        "keywords": [
            "predictive growth roi simulator"
        ],
        "answer": "The simulator lets you adjust monthly growth spend and an optimization multiplier, then recalculates illustrative pipeline, qualified-lead, and ROAS estimates."
    },
    {
        "category": "Growth & Marketing",
        "question": "What is ROAS?",
        "keywords": [
            "roas return ad spend"
        ],
        "answer": "Return on Ad Spend compares revenue attributed to advertising with the advertising cost. Confirm the calculation's revenue and cost definitions before comparing campaigns."
    },
    {
        "category": "Growth & Marketing",
        "question": "What is the difference between ROI and ROAS?",
        "keywords": [
            "roi versus roas difference"
        ],
        "answer": "ROAS focuses on revenue relative to advertising spend. ROI is broader and compares net gain with total investment and costs."
    },
    {
        "category": "Growth & Marketing",
        "question": "What is a conversion funnel?",
        "keywords": [
            "conversion funnel stages"
        ],
        "answer": "A conversion funnel represents stages people move through, from awareness and engagement to evaluation and conversion. Stage rates help identify drop-off."
    },
    {
        "category": "Growth & Marketing",
        "question": "What are qualified leads?",
        "keywords": [
            "qualified leads definition"
        ],
        "answer": "Qualified leads are prospects that meet defined fit or intent criteria. The criteria should be documented so lead counts are meaningful."
    },
    {
        "category": "Growth & Marketing",
        "question": "What is marketing attribution?",
        "keywords": [
            "marketing attribution channels"
        ],
        "answer": "Marketing attribution assigns credit to marketing touchpoints that contribute to a conversion. Different attribution models can produce different results."
    },
    {
        "category": "Growth & Marketing",
        "question": "What is A/B testing?",
        "keywords": [
            "ab testing split test"
        ],
        "answer": "A/B testing compares two or more variants under a defined experiment to determine whether a change affects a chosen outcome."
    },
    {
        "category": "Growth & Marketing",
        "question": "What does the A/B Variant #09 lift mean?",
        "keywords": [
            "variant 09 lift 28.6"
        ],
        "answer": "The displayed lift is a modeled demonstration value. It should not be interpreted as a measured experiment result unless supported by actual experiment data and statistical analysis."
    },
    {
        "category": "Growth & Marketing",
        "question": "Are the funnel metrics live?",
        "keywords": [
            "marketing funnel live metrics"
        ],
        "answer": "The current funnel is labeled illustrative. Its counts and percentages demonstrate conversion progression rather than verified live campaign telemetry."
    },
    {
        "category": "Growth & Marketing",
        "question": "How does the spend slider work?",
        "keywords": [
            "monthly growth spend slider"
        ],
        "answer": "Adjust Monthly Growth Spend in the simulator. The displayed estimate outputs recalculate based on the selected spend and optimization multiplier."
    },
    {
        "category": "Growth & Marketing",
        "question": "What is the optimization multiplier?",
        "keywords": [
            "ai funnel optimization multiplier"
        ],
        "answer": "The multiplier is a simulation input used to model the effect of funnel optimization on estimated outputs. It is not a guarantee of actual performance."
    },
    {
        "category": "Growth & Marketing",
        "question": "What is an estimated pipeline?",
        "keywords": [
            "estimated pipeline sales value"
        ],
        "answer": "Estimated pipeline represents a modeled value of potential opportunities. It is not booked revenue or a guaranteed sales outcome."
    },
    {
        "category": "Growth & Marketing",
        "question": "What are omnichannel impressions?",
        "keywords": [
            "omnichannel impressions meaning"
        ],
        "answer": "Omnichannel impressions are exposure events across multiple marketing channels. The metric should be deduplicated and defined consistently when used in real reporting."
    },
    {
        "category": "Growth & Marketing",
        "question": "How can I improve conversion rates?",
        "keywords": [
            "improve conversion rate optimization"
        ],
        "answer": "Review each funnel stage, identify the largest meaningful drop-off, test a focused change, and measure results against a defined baseline."
    },
    {
        "category": "Tools & Reports",
        "question": "How do I download a PDF report?",
        "keywords": [
            "download pdf export report"
        ],
        "answer": "Use the PDF export control in the relevant tool after generating a report. Check the downloaded file before sharing it."
    },
    {
        "category": "Tools & Reports",
        "question": "How do I download a JSON report?",
        "keywords": [
            "download json export report"
        ],
        "answer": "Use the JSON export control when available. JSON preserves structured fields and is useful for further analysis or passing report data to another tool."
    },
    {
        "category": "Tools & Reports",
        "question": "Why does a report say demonstration data?",
        "keywords": [
            "report demonstration data simulated"
        ],
        "answer": "That label indicates the report contains illustrative or simulated information. Do not present it as a verified measurement from a live system."
    },
    {
        "category": "Tools & Reports",
        "question": "How do I copy a generated prompt?",
        "keywords": [
            "copy prompt generated prompt"
        ],
        "answer": "Select the Copy Prompt button beneath the generated prompt. If clipboard access is blocked, select and copy the displayed text manually."
    },
    {
        "category": "Tools & Reports",
        "question": "What should I ask an external AI to do with a report?",
        "keywords": [
            "external ai analyze report prompt"
        ],
        "answer": "Ask it to summarize findings, rank issues by impact, distinguish evidence from assumptions, propose practical remediation, and list verification steps."
    },
    {
        "category": "Tools & Reports",
        "question": "Why does the assistant not understand my question?",
        "keywords": [
            "assistant understand question not recognized"
        ],
        "answer": "Try one specific question using the name of the tool or workspace. This assistant uses predefined local matching, so it may not recognize every wording."
    },
    {
        "category": "Tools & Reports",
        "question": "What happens when the assistant has no answer?",
        "keywords": [
            "unknown question fallback no answer"
        ],
        "answer": "If no predefined answer matches, the assistant will say it does not have that answer yet and direct you to the current tools while support content is expanded."
    },
    {
        "category": "Tools & Reports",
        "question": "Can I ask follow-up questions?",
        "keywords": [
            "follow up context conversation"
        ],
        "answer": "You can ask follow-up questions, but this local assistant does not have a live language model. Include the tool name and relevant details to improve matching."
    },
    {
        "category": "Tools & Reports",
        "question": "How do I refresh the chat?",
        "keywords": [
            "refresh reset conversation"
        ],
        "answer": "Use the refresh icon in the chat header or beside the input to clear the current conversation and show the workspace welcome message again."
    },
    {
        "category": "Tools & Reports",
        "question": "Is my chat sent to a support agent?",
        "keywords": [
            "chat support agent sent messages"
        ],
        "answer": "No. This local chat runs in the browser and does not send messages to a live support agent. Use the About page's Request Briefing form for an enquiry."
    },
    {
        "category": "Tools & Reports",
        "question": "Can the assistant inspect my website?",
        "keywords": [
            "assistant inspect website url scan"
        ],
        "answer": "No. The assistant explains the platform and its tools. Use Website Analyzer for the supported analysis workflow and review its mode and limitations."
    },
    {
        "category": "Tools & Reports",
        "question": "Why is the website analysis limited?",
        "keywords": [
            "analysis limitation quota cors"
        ],
        "answer": "Browser permissions, cross-origin restrictions, API quotas, and the selected demo mode can limit analysis. Review the tool's error message and available alternative input."
    },
    {
        "category": "Tools & Reports",
        "question": "What is a CORS error?",
        "keywords": [
            "cors cross origin error"
        ],
        "answer": "Cross-Origin Resource Sharing is a browser security mechanism that controls whether a page can read responses from another origin. A target server may need to allow the requesting origin."
    },
    {
        "category": "Tools & Reports",
        "question": "What should I include when reporting a bug?",
        "keywords": [
            "report bug issue support"
        ],
        "answer": "Include the workspace, tool name, steps to reproduce, expected behavior, actual behavior, browser, and any visible error message. Avoid including credentials or secrets."
    },
    {
        "category": "Tools & Reports",
        "question": "Can I use generated recommendations directly?",
        "keywords": [
            "apply recommendations verify"
        ],
        "answer": "Review recommendations before implementation. Confirm they fit your environment, test changes safely, and verify the outcome."
    }
];

  const MATCH_STOP_WORDS = new Set([
    'a','an','and','are','as','at','be','can','do','does','for','from','how','i',
    'in','is','it','me','of','on','or','the','this','to','what','when','where',
    'which','who','why','with','you','your'
  ]);

  function normalizeQuestion(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9.+#]+/g, ' ').trim().replace(/\s+/g, ' ');
  }

  function findKnowledgeAnswer(message) {
    const normalized = normalizeQuestion(message);
    const inputWords = new Set(normalized.split(' ').filter(word => word.length > 1 && !MATCH_STOP_WORDS.has(word)));
    let best = null;
    let bestScore = 0;

    for (const item of KNOWLEDGE_BASE) {
      const question = normalizeQuestion(item.question);
      if (normalized === question) return item.answer;

      let score = 0;
      if (question && normalized.includes(question)) score += 12;

      for (const phrase of item.keywords) {
        const normalizedPhrase = normalizeQuestion(phrase);
        if (normalizedPhrase && normalized.includes(normalizedPhrase)) {
          score += 5;
          continue;
        }
        const phraseWords = normalizedPhrase.split(' ').filter(word => word.length > 1 && !MATCH_STOP_WORDS.has(word));
        if (phraseWords.length && phraseWords.every(word => inputWords.has(word))) score += 2.5;
        else if (phraseWords.length === 1 && inputWords.has(phraseWords[0])) score += 1.5;
      }

      const questionWords = question.split(' ').filter(word => word.length > 2 && !MATCH_STOP_WORDS.has(word));
      const overlap = questionWords.filter(word => inputWords.has(word)).length;
      score += Math.min(overlap, 4) * 0.75;

      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }

    return bestScore >= 3.5 && best ? best.answer : null;
  }

  let currentRoute = 'home';
  let opened = false;
  let greetedRoute = null;
  let history = [];

  const $ = (sel, root = document) => root.querySelector(sel);
  const getRoute = () => {
    const active = $('.page-section.active');
    if (active && active.id.startsWith('page-')) return active.id.slice(5);
    return 'home';
  };

  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }


  function buildPromptResponse(message) {
    const text = message.toLowerCase();
    let title, focus;
    if (/priorit|severity|impact|finding/.test(text)) {
      title = 'Prioritize Website Analysis Findings';
      focus = 'Rank every finding by severity, user impact, exploitability or operational risk, and urgency. Separate confirmed evidence from assumptions. Explain why each issue matters and identify the highest-value fixes first.';
    } else if (/remediat|actionable|fix|implementation plan/.test(text)) {
      title = 'Website Remediation Plan';
      focus = 'Create a sequenced remediation roadmap. For each finding, explain the root cause, recommended change, implementation example where useful, dependencies, effort, validation steps, and regression risks. Group work into immediate, short-term, and later improvements.';
    } else if (/limitation|verification|verify|evidence|manual check/.test(text)) {
      title = 'Audit Limitations and Verification Review';
      focus = 'Assess the reliability and scope of each conclusion. Identify what the supplied report proves, what remains uncertain, what the static analysis cannot measure, and which manual, browser-based, server-side, or external checks are needed to verify the findings.';
    } else {
      return null;
    }

    const report = window.AutoCyberPromptContext || null;
    const reportText = report && report.summary ? report.summary : 'No report findings have been automatically attached to this chat. Attach the PDF or JSON analysis report to the external AI platform together with this prompt.';
    const prompt = `You are a senior website engineering, quality, and technical audit specialist. ${focus}\n\nUse the supplied AutoCyber analysis report as the primary evidence. ${reportText}\n\nRequirements:\n- Do not invent measurements, test results, vulnerabilities, or compliance claims.\n- Distinguish observed evidence, interpretation, and assumptions.\n- Explain technical terms clearly and give practical, prioritized recommendations.\n- State any missing information and propose concrete verification steps.\n- Present the result with an executive summary, prioritized findings, detailed analysis, recommended actions, and a verification checklist.\n\nDeliverable: ${title}.`;
    return {
      title,
      prompt,
      guidance: 'Download the Website Analysis Report from AutoCyber as PDF or JSON. Open ChatGPT, Gemini, Claude, or another AI platform, attach the report, paste the prompt above, and submit it. PDF is convenient for reading; JSON preserves structured findings. Review the recommendations before applying changes, and verify each fix on the live site or in your test environment.'
    };
  }

  function addPromptMessage(result) {
    const list = $('#ai-chat-messages');
    if (!list) return;
    const bubble = make('section', 'ai-chat-message assistant ai-chat-rich-response');
    bubble.setAttribute('role', 'status');
    const heading = make('div', 'ai-chat-response-title', result.title);
    const promptLabel = make('div', 'ai-chat-response-label', 'GENERATED PROMPT');
    const prompt = make('pre', 'ai-chat-generated-prompt', result.prompt);
    const copy = make('button', 'ai-chat-copy-prompt ac-gradient-stroke-white-hover', 'Copy Prompt');
    copy.type = 'button';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(result.prompt);
        copy.textContent = 'Copied';
      } catch {
        const area = make('textarea', 'ai-chat-copy-fallback');
        area.value = result.prompt;
        bubble.appendChild(area); area.select();
        try { document.execCommand('copy'); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select prompt to copy'; }
        area.remove();
      }
      window.setTimeout(() => { copy.textContent = 'Copy Prompt'; }, 1600);
    });
    const guidance = make('section', 'ai-chat-guidance');
    guidance.append(make('div', 'ai-chat-guidance-title', 'How to use this prompt'), make('p', '', result.guidance));
    bubble.append(heading, promptLabel, prompt, copy, guidance);
    list.appendChild(bubble);
    list.scrollTop = list.scrollHeight;
    history.push({ role: 'assistant', text: result.title + '\n' + result.prompt + '\n' + result.guidance });
  }

  function addMessage(role, text) {
    const list = $('#ai-chat-messages');
    if (!list) return;
    const bubble = make('div', `ai-chat-message ${role}`, text);
    bubble.setAttribute('role', role === 'assistant' ? 'status' : 'listitem');
    list.appendChild(bubble);
    list.scrollTop = list.scrollHeight;
    history.push({ role, text });
  }

  function addTypingReply(text) {
    const list = $('#ai-chat-messages');
    const typing = make('div', 'ai-chat-message assistant');
    typing.innerHTML = '<span class="ai-chat-typing" aria-label="Assistant is typing"><i></i><i></i><i></i></span>';
    list.appendChild(typing);
    list.scrollTop = list.scrollHeight;
    window.setTimeout(() => {
      typing.remove();
      addMessage('assistant', text);
    }, 420);
  }

  function pageWelcome(route, firstOpen = false) {
    const info = PAGE_INFO[route] || PAGE_INFO.home;
    $('#ai-chat-context').textContent = `CURRENT WORKSPACE · ${info.name.toUpperCase()}`;
    if (greetedRoute !== route) {
      if (firstOpen || history.length === 0) addMessage('assistant', info.welcome);
      else addTypingReply(info.welcome);
      greetedRoute = route;
      renderSuggestions(info.suggestions);
    }
  }

  function renderSuggestions(items) {
    const wrap = $('#ai-chat-suggestions');
    wrap.replaceChildren();
    items.forEach(label => {
      const b = make('button', 'ai-chat-suggestion ac-gradient-stroke-white-hover', label);
      b.type = 'button';
      b.addEventListener('click', () => handleSend(label));
      wrap.appendChild(b);
    });
  }

  function findWorkspaceOverviewAnswer(message) {
    const normalized = normalizeQuestion(message);
    const asksForOverview = /\b(how (?:(do|does) )?(you|autocyber) (support|help)|how (can|does) (you|autocyber) help|what (can|does) (you|autocyber) do|what (services|capabilities|tools|support) (are )?(available|offered)|tell me about|explain|overview of)\b/.test(normalized);
    if (!asksForOverview) return null;

    if (/\b(web|website|web engineering|web development)\b/.test(normalized)) {
      return 'AutoCyber supports Web Engineering through website quality review, performance analysis, technical SEO, accessibility checks, and deployment-oriented workflows. The Web workspace includes tools and guidance such as Website Analyzer, Performance Analyzer, SEO Analyzer, Accessibility Checker, responsive design checks, sitemap and schema validation, HTTP header review, and edge deployment concepts. Choose the Web workspace to explore the available tools.';
    }
    if (/\b(cloud|cloud orchestration|infrastructure|kubernetes|docker)\b/.test(normalized)) {
      return 'AutoCyber supports Cloud Orchestration through infrastructure planning, cost estimation, deployment blueprints, container configuration, network planning, and capacity considerations. The Cloud workspace covers concepts and tools such as Dockerfile and Kubernetes YAML generation, subnet calculation, cloud readiness, capacity planning, regional infrastructure, scaling, and failover. Choose the Cloud workspace to explore the available tools.';
    }
    if (/\b(security|cybersecurity|threat|defense|defence)\b/.test(normalized)) {
      return 'AutoCyber supports Security Operations through security configuration guidance, defensive checks, threat-awareness demonstrations, and practical security utilities. The Security workspace includes topics such as password strength, security headers, SSL configuration, Content Security Policy, hashing, file integrity, JWT inspection, port configuration, and vulnerability checklists. Demonstration data and simulated monitoring should be treated as demonstrations, not live protection. Choose the Security workspace to explore the available modules.';
    }
    if (/\b(marketing|growth|campaign|conversion|analytics|roi)\b/.test(normalized)) {
      return 'AutoCyber supports Growth & Marketing through campaign planning concepts, conversion-funnel analysis, performance indicators, and modeled growth and ROI scenarios. The Marketing workspace presents tools and demonstrations for exploring campaign performance, audience engagement, funnel progression, and estimated outcomes. Treat modeled metrics as simulations rather than verified live campaign results. Choose the Marketing workspace to explore the available features.';
    }
    return null;
  }

  function getAnswer(message, route) {
    const workspaceAnswer = findWorkspaceOverviewAnswer(message);
    if (workspaceAnswer) return workspaceAnswer;

    const knowledgeAnswer = findKnowledgeAnswer(message);
    if (knowledgeAnswer) return knowledgeAnswer;

    const normalized = message.trim();
    for (const rule of RULES) if (rule.re.test(normalized)) return rule.answer;

    return "I can help you explore AutoCyber's Web Engineering, Cloud Orchestration, Security Operations, and Growth & Marketing capabilities.\n\nAsk me about a specific service, tool, workflow, or technical concept. I can explain available features and guide you to the relevant workspace.\n\nAdvanced AI Prompt Support: I can also help prepare detailed prompts for Web, Cloud, Security, Marketing, technical analysis, and problem-solving. You can use these prompts with ChatGPT, Google Gemini, Claude, or other external AI tools for further assistance.\n\nAutoCyber's local knowledge base and prompt-generation capabilities are expanding. More support will be available shortly.";
  }

  function handleSend(value) {
    const input = $('#ai-chat-input');
    const message = (value || input.value).trim();
    if (!message) return;
    addMessage('user', message);
    input.value = '';
    renderSuggestions([]);
    const promptResponse = buildPromptResponse(message);
    if (promptResponse) {
      const list = $('#ai-chat-messages');
      const typing = make('div', 'ai-chat-message assistant');
      typing.innerHTML = '<span class="ai-chat-typing" aria-label="Assistant is preparing a prompt"><i></i><i></i><i></i></span>';
      list.appendChild(typing);
      list.scrollTop = list.scrollHeight;
      window.setTimeout(() => { typing.remove(); addPromptMessage(promptResponse); }, 300);
    } else {
      addTypingReply(getAnswer(message, currentRoute || getRoute()));
    }
    input.focus();
  }

  function setOpen(value, workspaceOverride) {
    opened = value;
    const panel = $('#ai-chat-panel');
    const launcher = $('#sidebar-ai-launcher');
    panel.classList.toggle('is-open', value);
    const pageMain = panel.parentElement && panel.parentElement.matches('main') ? panel.parentElement : null;
    if (pageMain) pageMain.classList.toggle('ai-chat-main-open', value);
    panel.setAttribute('aria-hidden', String(!value));
    launcher.setAttribute('aria-expanded', String(value));
    if (value) {
      currentRoute = workspaceOverride || getRoute();
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      if (greetedRoute !== currentRoute) pageWelcome(currentRoute, history.length === 0);
      window.setTimeout(() => $('#ai-chat-input').focus(), 160);
    } else {
      launcher.focus();
    }
  }


  window.openAutoCyberAssistant = function(workspace = 'about') {
    currentRoute = workspace || 'about';
    setOpen(true, currentRoute);
  };

  function refreshConversation() {
    const list = $('#ai-chat-messages');
    if (!list) return;
    list.replaceChildren();
    history = [];
    greetedRoute = null;
    const input = $('#ai-chat-input');
    input.value = '';
    const route = currentRoute || getRoute();
    pageWelcome(route, true);
    input.focus();
  }

  function buildPanel() {
    const panel = make('section', 'ai-chat-panel');
    panel.id = 'ai-chat-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-label', 'AutoCyber AI Assistant chat support');
    panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML = `
      <header class="ai-chat-head">
        <div class="ai-chat-brand">
          <img class="ai-chat-avatar" src="main/client/autocyber-images/ai-assistant-logo.svg" alt="AutoCyber AI Assistant logo">
          <div><div class="ai-chat-title">AutoCyber Assistant</div><div class="ai-chat-status">Local knowledge assistant</div></div>
        </div>
        <div class="ai-chat-head-actions">
          <button type="button" class="ai-chat-icon-btn ai-chat-header-refresh ac-gradient-stroke-white-hover" id="ai-chat-refresh-top" aria-label="Refresh conversation" title="Refresh conversation"><i class="fa-solid fa-rotate-right"></i></button>
          <button type="button" class="ai-chat-icon-btn ac-gradient-stroke-white-hover" id="ai-chat-minimize" aria-label="Minimize chat">−</button>
          <button type="button" class="ai-chat-icon-btn ac-gradient-stroke-white-hover" id="ai-chat-close" aria-label="Close chat">×</button>
        </div>
      </header>
      <div class="ai-chat-context" id="ai-chat-context">CURRENT WORKSPACE · AUTOCYBER HOME</div>
      <div class="ai-chat-messages" id="ai-chat-messages" role="log" aria-live="polite"></div>
      <div class="ai-chat-suggestions" id="ai-chat-suggestions"></div>
      <form class="ai-chat-form" id="ai-chat-form">
        <button class="ai-chat-refresh ac-gradient-stroke-white-hover" id="ai-chat-refresh" type="button" aria-label="Refresh conversation" title="Refresh conversation"><i class="fa-solid fa-rotate-right"></i></button>
        <input class="ai-chat-input" id="ai-chat-input" type="text" maxlength="600" autocomplete="off" placeholder="Ask about this page..." aria-label="Your message">
        <button class="ai-chat-send ac-gradient-stroke-white-hover" type="submit" aria-label="Send message"><i class="fa-solid fa-paper-plane"></i></button>
      </form>
      <div class="ai-chat-note">Local knowledge assistant · 100 predefined Q&A entries · No live AI connection.</div>`;
    const pageMain = document.querySelector('main');
    if (pageMain) pageMain.appendChild(panel);
    else document.body.appendChild(panel);

    $('#ai-chat-form').addEventListener('submit', e => { e.preventDefault(); handleSend(); });
    $('#ai-chat-refresh').addEventListener('click', refreshConversation);
    $('#ai-chat-refresh-top').addEventListener('click', refreshConversation);
    $('#ai-chat-close').addEventListener('click', () => setOpen(false));
    $('#ai-chat-minimize').addEventListener('click', () => setOpen(false));
    $('#sidebar-ai-launcher').addEventListener('click', () => setOpen(!opened));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && opened) setOpen(false);
    });
  }

  function watchRouteChanges() {
    const originalNavigate = window.navigateTo;
    if (typeof originalNavigate === 'function') {
      window.navigateTo = function(route, closeMobile) {
        const result = originalNavigate.apply(this, arguments);
        currentRoute = route;
        if (opened && greetedRoute !== route) pageWelcome(route);
        return result;
      };
    }
  }

  function init() {
    buildPanel();
    currentRoute = getRoute();
    watchRouteChanges();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
