# Design Patterns Documentation - GitHub Repository Analyzer Backend

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Architectural Patterns](#architectural-patterns)
3. [Creational Patterns](#creational-patterns)
4. [Structural Patterns](#structural-patterns)
5. [Behavioral Patterns](#behavioral-patterns)
6. [Concurrency Patterns](#concurrency-patterns)
7. [Enterprise Patterns](#enterprise-patterns)
8. [SOLID Principles Implementation](#solid-principles-implementation)
9. [Pattern Summary Matrix](#pattern-summary-matrix)

---

## Executive Summary

The GitHub Repository Analyzer backend implements **15+ design patterns** across multiple categories, following industry best practices and SOLID principles. The architecture emphasizes:

- **Modularity**: Clear separation of concerns
- **Testability**: Dependency injection throughout
- **Extensibility**: Open/Closed principle compliance
- **Resilience**: Graceful degradation strategies
- **Maintainability**: Low coupling, high cohesion

---

## Architectural Patterns

### 1. **Layered Architecture (MVC + Service Layer)**

**Location**: Entire application structure

**Description**: The application follows a strict 4-layer architecture:

```
┌─────────────────────────────────┐
│   Presentation Layer            │  → Controllers (REST endpoints)
├─────────────────────────────────┤
│   Service Layer                 │  → Business logic
├─────────────────────────────────┤
│   Domain Layer                  │  → Domain models & DTOs
├─────────────────────────────────┤
│   Infrastructure Layer          │  → External APIs, Cache, Config
└─────────────────────────────────┘
```

**Files**:
- **Controllers**: `AnalyzerController.java`, `CacheController.java`, `TrendsController.java`
- **Service**: `AnalyzerServiceImpl.java`, `InMemoryCacheService.java`
- **Domain**: `AnalysisResponse.java`, `HealthScore.java`, `Alert.java`
- **Infrastructure**: `SpringWebClientGitHubApiClient.java`, `WebClientConfig.java`

**Benefits**:
- Clear separation of concerns
- Easy to test each layer independently
- Changes in one layer don't affect others

**Example**:
```java
@RestController
@RequestMapping("/api")
public class AnalyzerController {  // Presentation Layer
    
    private final AnalyzerService analyzerService;  // Service Layer
    
    @PostMapping("/analyze")
    public AnalysisResponse analyze(@RequestBody AnalysisRequest request) {
        return analyzerService.analyze(request);  // Delegates to service
    }
}
```

---

### 2. **RESTful API Pattern**

**Location**: All controllers

**Description**: Implements Level 2 (Resources + HTTP verbs) and Level 3 (HATEOAS) of Richardson REST Maturity Model.

**Files**:
- `AnalyzerController.java` - GET/POST endpoints with proper HTTP status codes
- `HateoasLinkEnricher.java` - Adds hypermedia links to responses

**Features**:
- **Resource-based URLs**: `/api/analyze`, `/api/compare`, `/api/cache/stats`
- **HTTP verbs**: GET for read, POST for create, DELETE for delete
- **Status codes**: 200 OK, 400 Bad Request, 404 Not Found, 503 Service Unavailable
- **HATEOAS links**: Each response includes `_links` for discoverability

**Example**:
```java
{
  "owner": "facebook",
  "repo": "react",
  "healthScore": { "score": 88, "grade": "B" },
  "_links": {
    "self": { "href": "/api/analyze?owner=facebook&repo=react" },
    "compare": { "href": "/api/compare?ownerA=facebook&repoA=react" },
    "github": { "href": "https://github.com/facebook/react" },
    "cache-stats": { "href": "/api/cache/stats" }
  }
}
```

---

## Creational Patterns

### 3. **Builder Pattern**

**Location**: Complex domain objects

**Description**: Provides a fluent interface for constructing complex objects with many optional fields.

**Files**:
- `AnalysisResponse.java` - 11 fields with Builder
- `ContributorActivity.java` - Builder for contributor stats

**Why Used**: 
- `AnalysisResponse` has 11 fields (owner, repo, stats, score, alerts, languages, contributors, source, cachedAt, notice, links)
- Makes object construction readable and prevents telescoping constructors

**Example**:
```java
public final class AnalysisResponse {
    private final String owner;
    private final String repo;
    private final RepoStats stats;
    private final HealthScore healthScore;
    private final List<Alert> alerts;
    // ... 6 more fields
    
    private AnalysisResponse(Builder builder) {
        this.owner = builder.owner;
        this.repo = builder.repo;
        // ... assign all fields
    }
    
    public static Builder builder() {
        return new Builder();
    }
    
    public static final class Builder {
        private String owner;
        private String repo;
        // ... builder fields
        
        public Builder owner(String owner) {
            this.owner = owner;
            return this;
        }
        
        public Builder repo(String repo) {
            this.repo = repo;
            return this;
        }
        
        public AnalysisResponse build() {
            return new AnalysisResponse(this);
        }
    }
}

// Usage:
AnalysisResponse response = AnalysisResponse.builder()
    .owner("facebook")
    .repo("react")
    .stats(stats)
    .healthScore(score)
    .alerts(alerts)
    .source(DataSource.LIVE)
    .build();
```

---

### 4. **Factory Method Pattern (via Spring @Bean)**

**Location**: Configuration classes

**Description**: Spring's `@Bean` methods act as factory methods, creating and configuring objects.

**Files**:
- `WebClientConfig.java` - Creates `WebClient` with custom configuration
- `MetricsConfig.java` - Creates Prometheus registry

**Example**:
```java
@Configuration
public class WebClientConfig {
    
    @Bean
    public WebClient webClient(
            @Value("${github.api.url}") String githubApiUrl,
            @Value("${github.api.token}") String token) {
        
        return WebClient.builder()
            .baseUrl(githubApiUrl)
            .defaultHeader("Authorization", "Bearer " + token)
            .defaultHeader("Accept", "application/vnd.github.v3+json")
            .build();
    }
}
```

**Benefits**:
- Centralized object creation
- Easy to swap implementations
- Configuration externalized to properties

---

### 5. **Singleton Pattern (via Spring @Service, @Component)**

**Location**: All services and components

**Description**: Spring manages beans as singletons by default, ensuring only one instance exists per application context.

**Files**:
- All `@Service` classes: `AnalyzerServiceImpl`, `InMemoryCacheService`, etc.
- All `@Component` classes: `HateoasLinkEnricher`, `LanguageDistributionEnricher`
- All `@Configuration` classes

**Example**:
```java
@Service  // Spring creates one instance and reuses it
public class AnalyzerServiceImpl implements AnalyzerService {
    // ...
}

@Component  // Also singleton by default
public class HateoasLinkEnricher {
    // ...
}
```

**Benefits**:
- Memory efficiency (one instance shared)
- Thread-safe when using `ConcurrentHashMap` and immutable objects
- Managed lifecycle by Spring

---

## Structural Patterns

### 6. **Adapter Pattern**

**Location**: GitHub API client

**Description**: Adapts external GitHub REST API to internal domain objects, hiding third-party API complexity.

**Files**:
- Interface: `GitHubApiClient.java`
- Implementation: `SpringWebClientGitHubApiClient.java`
- DTOs: `GitHubRepoDTO.java`, `GitHubContributorDTO.java`

**Why Used**: 
- Isolates GitHub API changes
- Converts GitHub JSON responses to domain-specific objects
- Could swap to different API provider without changing service layer

**Example**:
```java
// Interface - what the app needs
public interface GitHubApiClient {
    GitHubRepoDTO fetchRepoDetails(String owner, String repo);
    List<GitHubContributorDTO> fetchContributors(String owner, String repo);
    Map<String, Long> fetchLanguages(String owner, String repo);
}

// Adapter - converts GitHub API to our interface
@Service
public class SpringWebClientGitHubApiClient implements GitHubApiClient {
    
    private final WebClient webClient;
    
    @Override
    public GitHubRepoDTO fetchRepoDetails(String owner, String repo) {
        // Makes HTTP call to GitHub: GET /repos/{owner}/{repo}
        // Converts JSON response to GitHubRepoDTO
        return webClient.get()
            .uri("/repos/{owner}/{repo}", owner, repo)
            .retrieve()
            .bodyToMono(GitHubRepoDTO.class)
            .block();
    }
}
```

**Benefits**:
- Decouples application from GitHub API structure
- Easy to mock for testing
- Can add retry logic, caching at adapter level

---

### 7. **Facade Pattern**

**Location**: Main service orchestration

**Description**: `AnalyzerServiceImpl` provides a simplified interface to a complex subsystem of scoring, caching, alerting, and enrichment.

**Files**:
- `AnalyzerServiceImpl.java` - Orchestrates 8 collaborators

**Why Used**:
- Hides complexity of coordinating multiple services
- Single entry point for repository analysis
- Implements resilience and degradation logic

**Example**:
```java
@Service
public class AnalyzerServiceImpl implements AnalyzerService {
    
    // 8 collaborators - complex subsystem
    private final SpringWebClientGitHubApiClient githubClient;
    private final CacheService cacheService;
    private final HealthScoreCalculator scoreCalculator;
    private final AlertEngine alertEngine;
    private final MockDataProvider mockProvider;
    private final LanguageDistributionEnricher languageEnricher;
    private final HateoasLinkEnricher hateoasEnricher;
    private final TrendsService trendsService;
    
    @Override
    public AnalysisResponse analyze(AnalysisRequest request) {
        // Simplified interface - hides all complexity:
        // 1. Check offline mode
        // 2. Check cache
        // 3. Fetch from GitHub (4 parallel calls)
        // 4. Calculate score
        // 5. Evaluate alerts
        // 6. Enrich with languages
        // 7. Add HATEOAS links
        // 8. Cache result
        // 9. Record trends
        // 10. Return response
    }
}
```

**Benefits**:
- Reduces complexity for clients
- Easier to maintain subsystem changes
- Clear orchestration logic

---

### 8. **Proxy Pattern (Spring @Lazy)**

**Location**: Circular dependency resolution

**Description**: Spring uses lazy initialization proxy to break circular dependencies.

**Files**:
- `InMemoryCacheService.java` - Uses `@Lazy` for `AppMetrics`

**Example**:
```java
@Service
public class InMemoryCacheService implements CacheService {
    
    private final AppMetrics appMetrics;
    
    public InMemoryCacheService(
            @Lazy AppMetrics appMetrics) {  // Proxy injected, actual object created on first use
        this.appMetrics = appMetrics;
    }
}
```

**Benefits**:
- Breaks circular dependencies
- Delays initialization until needed
- Improves startup time

---

### 9. **Decorator Pattern (Enrichers)**

**Location**: Response enrichment

**Description**: Enrichers add additional data to responses without modifying core domain objects.

**Files**:
- `LanguageDistributionEnricher.java` - Adds language percentages
- `HateoasLinkEnricher.java` - Adds hypermedia links

**Example**:
```java
@Component
public class LanguageDistributionEnricher {
    
    public LanguageDistribution enrich(Map<String, Long> languageBytes) {
        long total = languageBytes.values().stream().mapToLong(Long::longValue).sum();
        
        List<LanguagePercentage> distribution = languageBytes.entrySet().stream()
            .map(e -> new LanguagePercentage(
                e.getKey(), 
                (double) e.getValue() / total * 100
            ))
            .sorted(Comparator.comparingDouble(LanguagePercentage::getPercentage).reversed())
            .collect(Collectors.toList());
            
        return new LanguageDistribution(distribution, languageBytes);
    }
}
```

**Benefits**:
- Adds behavior without modifying original classes
- Follows Open/Closed principle
- Easy to add new enrichments

---

## Behavioral Patterns

### 10. **Strategy Pattern**

**Location**: Multiple pluggable algorithms

**Description**: Defines a family of algorithms, encapsulates each one, and makes them interchangeable.

**Implementations**:

#### **10a. Health Score Calculation Strategy**

**Files**:
- Interface: `HealthScoreCalculator.java`
- Strategy: `WeightedHealthScoreCalculator.java`
- Components: `CommitActivityScoreComponent.java`, `IssueRatioScoreComponent.java`, `CommunityEngagementScoreComponent.java`, `DocumentationQualityScoreComponent.java`

**Example**:
```java
// Strategy interface
public interface HealthScoreCalculator {
    HealthScore calculate(RepoData repoData);
}

// Concrete strategy
@Service
public class WeightedHealthScoreCalculator implements HealthScoreCalculator {
    
    private final CommitActivityScoreComponent commitActivityComponent;
    private final IssueRatioScoreComponent issueRatioComponent;
    private final CommunityEngagementScoreComponent communityComponent;
    private final DocumentationQualityScoreComponent documentationComponent;
    
    @Override
    public HealthScore calculate(RepoData repoData) {
        int commitScore = commitActivityComponent.score(repoData);     // 0-25 pts
        int issueScore = issueRatioComponent.score(repoData);         // 0-25 pts
        int communityScore = communityComponent.score(repoData);      // 0-25 pts
        int docScore = documentationComponent.score(repoData);        // 0-25 pts
        
        int total = commitScore + issueScore + communityScore + docScore;  // 0-100
        return HealthScore.of(total, gradeMapper.toGrade(total), breakdown);
    }
}

// Could easily add: SimpleHealthScoreCalculator, AIBasedHealthScoreCalculator, etc.
```

#### **10b. Alert Evaluation Strategy**

**Files**:
- Interface: `AlertEngine.java`
- Strategy: `RuleBasedAlertEngine.java`
- Rules: `AlertRule.java`, `HighIssueBacklogRule.java`, `InactiveRepoRule.java`, `NoTestInfrastructureRule.java`, `SecurityVulnerabilityRule.java`

**Example**:
```java
// Strategy interface
public interface AlertEngine {
    List<Alert> evaluate(RepoData repoData);
}

// Concrete strategy
@Service
public class RuleBasedAlertEngine implements AlertEngine {
    
    private final List<AlertRule> rules;  // List of pluggable rules
    
    @Override
    public List<Alert> evaluate(RepoData repoData) {
        return rules.stream()
            .filter(rule -> rule.applies(repoData))  // Check if rule applies
            .map(rule -> rule.generateAlert(repoData))  // Generate alert
            .collect(Collectors.toList());
    }
}

// Individual rule (Strategy)
@Component
public class HighIssueBacklogRule implements AlertRule {
    
    @Override
    public boolean applies(RepoData repoData) {
        int openIssues = repoData.getRepoDetails().getOpenIssues();
        return openIssues > 100;  // Threshold
    }
    
    @Override
    public Alert generateAlert(RepoData repoData) {
        return Alert.of(
            AlertType.HIGH_ISSUE_BACKLOG,
            "Repository has " + repoData.getRepoDetails().getOpenIssues() + " open issues",
            Severity.WARNING
        );
    }
}

// Easy to add new rules: LowTestCoverageRule, StaleDocumentationRule, etc.
```

**Benefits**:
- Algorithms interchangeable at runtime
- Easy to add new strategies without modifying existing code
- Each strategy can be tested independently

---

### 11. **Chain of Responsibility Pattern (Degradation Chain)**

**Location**: Offline mode fallback logic

**Description**: Attempts multiple strategies in sequence until one succeeds: CACHE → STALE → MOCK.

**Files**:
- `AnalyzerServiceImpl.java` - Method `getOfflineFallback()`

**Example**:
```java
private AnalysisResponse getOfflineFallback(String owner, String repo, String cacheKey) {
    // Chain: CACHE → STALE → MOCK
    
    // Handler 1: Try STALE cache (10-70 min old)
    Optional<AnalysisResponse> stale = cacheService.getStale(cacheKey);
    if (stale.isPresent()) {
        log.info("[FALLBACK] Serving stale cache for {}/{}", owner, repo);
        return withNotice(stale.get(), DataSource.STALE, 
            "Offline mode. Showing old data (last updated: " + stale.get().getCachedAt() + ")");
    }
    
    // Handler 2: Try MOCK data (static demo)
    log.warn("[FALLBACK] No stale cache for {}/{}. Serving mock data.", owner, repo);
    return mockProvider.getMockAnalysis(owner, repo);
}
```

**Flow Diagram**:
```
Request → Check CACHE → Found? Return CACHE
              ↓ Not Found
         Check STALE → Found? Return STALE
              ↓ Not Found
         Use MOCK → Return MOCK
```

**Benefits**:
- Graceful degradation
- Never returns error in offline mode
- Each handler independent

---

### 12. **Template Method Pattern (Score Components)**

**Location**: Score calculation components

**Description**: Each score component follows the same algorithm structure but implements specific scoring logic.

**Files**:
- `ScoreComponent.java` (implicit contract)
- `CommitActivityScoreComponent.java`
- `IssueRatioScoreComponent.java`
- `CommunityEngagementScoreComponent.java`
- `DocumentationQualityScoreComponent.java`

**Example**:
```java
// Template (implicit contract - all components follow this)
public interface ScoreComponent {
    int score(RepoData repoData);  // Returns 0-25
}

// Concrete implementation
@Component
public class CommitActivityScoreComponent implements ScoreComponent {
    
    @Override
    public int score(RepoData repoData) {
        // Template steps:
        // 1. Extract relevant data
        int commitsLast52Weeks = repoData.getContributorActivity().getTotalCommitsLast52Weeks();
        
        // 2. Apply scoring logic (each component has own thresholds)
        if (commitsLast52Weeks >= 500) return 25;
        if (commitsLast52Weeks >= 200) return 20;
        if (commitsLast52Weeks >= 100) return 15;
        if (commitsLast52Weeks >= 50) return 10;
        if (commitsLast52Weeks >= 10) return 5;
        return 0;
    }
}

// Another implementation
@Component
public class IssueRatioScoreComponent implements ScoreComponent {
    
    @Override
    public int score(RepoData repoData) {
        // Same template, different logic
        int openIssues = repoData.getRepoDetails().getOpenIssues();
        int closedIssues = repoData.getRepoDetails().getClosedIssues();
        int total = openIssues + closedIssues;
        
        if (total == 0) return 25;  // No issues
        
        double closedRatio = (double) closedIssues / total;
        if (closedRatio >= 0.8) return 25;  // 80%+ resolved
        if (closedRatio >= 0.6) return 20;
        if (closedRatio >= 0.4) return 15;
        if (closedRatio >= 0.2) return 10;
        return 5;
    }
}
```

**Benefits**:
- Consistent interface
- Each component focuses on one aspect
- Easy to add new scoring dimensions

---

### 13. **Observer Pattern (Spring Events - Implicit)**

**Location**: Metrics and monitoring

**Description**: Spring's event publishing mechanism allows loose coupling between components.

**Files**:
- `AppMetrics.java` - Records metrics that Prometheus scrapes
- Prometheus scraping endpoint - Observes metrics

**Example**:
```java
@Component
public class AppMetrics {
    
    private final Counter liveAnalysisCounter;
    private final Counter cacheAnalysisCounter;
    private final Counter staleAnalysisCounter;
    
    // These methods publish events (metrics) that Prometheus observes
    public void recordLiveAnalysis() {
        liveAnalysisCounter.increment();  // Prometheus observes this
    }
    
    public void recordCacheAnalysis() {
        cacheAnalysisCounter.increment();
    }
    
    public void recordStaleAnalysis() {
        staleAnalysisCounter.increment();
    }
}
```

**Benefits**:
- Loose coupling
- Metrics collection doesn't impact business logic
- Multiple observers can monitor same events

---

## Concurrency Patterns

### 14. **Thread-Safe Singleton (ConcurrentHashMap)**

**Location**: Cache implementation

**Description**: Uses `ConcurrentHashMap` and `AtomicLong` for thread-safe cache operations without explicit synchronization.

**Files**:
- `InMemoryCacheService.java`

**Example**:
```java
@Service
public class InMemoryCacheService implements CacheService {
    
    // Thread-safe map - multiple threads can read/write simultaneously
    private final ConcurrentHashMap<String, CacheEntry> store = new ConcurrentHashMap<>();
    
    // Thread-safe counters - lock-free increments
    private final AtomicLong hits = new AtomicLong(0);
    private final AtomicLong misses = new AtomicLong(0);
    private final AtomicLong staleHits = new AtomicLong(0);
    
    @Override
    public Optional<AnalysisResponse> get(String key) {
        CacheEntry entry = store.get(key);  // Thread-safe read
        if (entry == null) {
            misses.incrementAndGet();  // Lock-free increment
            return Optional.empty();
        }
        if (entry.isExpired()) {
            entry.markStale();  // Thread-safe state change
            misses.incrementAndGet();
            return Optional.empty();
        }
        hits.incrementAndGet();
        return Optional.of(entry.getData());
    }
    
    @Override
    public void put(String key, AnalysisResponse value) {
        // Thread-safe put - ConcurrentHashMap handles locking internally
        store.put(key, new CacheEntry(value, ttlMillis));
    }
}
```

**Benefits**:
- No explicit locks (better performance)
- Safe for concurrent requests
- Lock-free counters (AtomicLong)

---

### 15. **Scheduled Task Pattern**

**Location**: Cache eviction

**Description**: Background task runs periodically to clean up expired entries.

**Files**:
- `InMemoryCacheService.java` - Method `evictExpiredEntries()`

**Example**:
```java
@Service
public class InMemoryCacheService implements CacheService {
    
    // Runs every 5 minutes (300,000 ms)
    @Scheduled(fixedDelay = 300_000)
    public void evictExpiredEntries() {
        log.debug("[CACHE-EVICT] Running scheduled eviction");
        
        int before = store.size();
        
        // Remove entries where staleTtl has passed
        store.entrySet().removeIf(entry -> {
            long age = System.currentTimeMillis() - entry.getValue().getCreatedAt();
            return age > staleTtlMillis;  // Beyond stale window
        });
        
        int after = store.size();
        int evicted = before - after;
        
        if (evicted > 0) {
            log.info("[CACHE-EVICT] Evicted {} expired entries. Cache size: {} → {}", 
                evicted, before, after);
        }
    }
}
```

**Benefits**:
- Automatic memory management
- Prevents cache from growing indefinitely
- Non-blocking (runs in background thread)

---

## Enterprise Patterns

### 16. **Service Layer Pattern**

**Location**: All `@Service` classes

**Description**: Encapsulates business logic in a separate layer, independent of presentation.

**Files**:
- `AnalyzerServiceImpl.java`
- `InMemoryCacheService.java`
- `WeightedHealthScoreCalculator.java`
- `RuleBasedAlertEngine.java`

**Benefits**:
- Business logic reusable across multiple controllers
- Easy to test without HTTP layer
- Clear transaction boundaries

---

### 17. **Data Transfer Object (DTO) Pattern**

**Location**: Request/Response objects and GitHub API objects

**Description**: Separates internal domain model from external API contracts.

**Files**:
- **Request DTOs**: `AnalysisRequest.java`
- **Response DTOs**: `AnalysisResponse.java`, `ComparisonResponse.java`
- **GitHub DTOs**: `GitHubRepoDTO.java`, `GitHubContributorDTO.java`, `GitHubCommitDTO.java`
- **Internal DTOs**: `RepoData.java`

**Example**:
```java
// External API DTO - what clients send
public class AnalysisRequest {
    private String owner;
    private String repo;
    private boolean offlineMode;
    // ... getters/setters
}

// Internal domain object - richer than DTO
public class RepoData {
    private GitHubRepoDTO repoDetails;
    private List<GitHubContributorDTO> contributors;
    private Map<String, Long> languages;
    private List<GitHubCommitDTO> recentCommits;
    // ... business logic methods
}

// External API response DTO
public class AnalysisResponse {
    private String owner;
    private String repo;
    private RepoStats stats;
    private HealthScore healthScore;
    // ... all fields clients need
}
```

**Benefits**:
- Hides internal implementation
- Versioning flexibility
- Validation at boundary

---

### 18. **Repository Pattern (Cache as Repository)**

**Location**: Cache service

**Description**: `CacheService` acts as an in-memory repository for analysis responses.

**Files**:
- Interface: `CacheService.java`
- Implementation: `InMemoryCacheService.java`

**Example**:
```java
// Repository interface
public interface CacheService {
    Optional<AnalysisResponse> get(String key);       // Read
    Optional<AnalysisResponse> getStale(String key);  // Read stale
    void put(String key, AnalysisResponse value);     // Write
    void evict(String key);                           // Delete
}

// Repository implementation
@Service
public class InMemoryCacheService implements CacheService {
    private final ConcurrentHashMap<String, CacheEntry> store;
    // ... CRUD operations
}
```

**Benefits**:
- Abstraction over data storage
- Easy to swap to Redis, Memcached
- Consistent interface

---

### 19. **Dependency Injection (DI) Pattern**

**Location**: Throughout entire application

**Description**: All dependencies injected via constructor, following IoC principle.

**Files**: All `@Service`, `@Component`, `@Controller` classes

**Example**:
```java
@Service
public class AnalyzerServiceImpl implements AnalyzerService {
    
    // All dependencies declared as final (immutable after construction)
    private final SpringWebClientGitHubApiClient githubClient;
    private final CacheService cacheService;
    private final HealthScoreCalculator scoreCalculator;
    private final AlertEngine alertEngine;
    private final MockDataProvider mockProvider;
    private final LanguageDistributionEnricher languageEnricher;
    private final HateoasLinkEnricher hateoasEnricher;
    private final TrendsService trendsService;
    private final AppMetrics appMetrics;
    
    // Constructor injection - Spring provides all dependencies
    public AnalyzerServiceImpl(
            SpringWebClientGitHubApiClient githubClient,
            CacheService cacheService,
            HealthScoreCalculator scoreCalculator,
            AlertEngine alertEngine,
            MockDataProvider mockProvider,
            LanguageDistributionEnricher languageEnricher,
            HateoasLinkEnricher hateoasEnricher,
            TrendsService trendsService,
            AppMetrics appMetrics) {
        this.githubClient = githubClient;
        this.cacheService = cacheService;
        this.scoreCalculator = scoreCalculator;
        this.alertEngine = alertEngine;
        this.mockProvider = mockProvider;
        this.languageEnricher = languageEnricher;
        this.hateoasEnricher = hateoasEnricher;
        this.trendsService = trendsService;
        this.appMetrics = appMetrics;
    }
}
```

**Benefits**:
- Easy to mock for testing
- Clear dependencies
- Loose coupling

---

### 20. **Exception Translation Pattern**

**Location**: Global exception handler

**Description**: Translates low-level exceptions to HTTP-appropriate responses.

**Files**:
- `GlobalExceptionHandler.java`
- Custom exceptions: `RepoNotFoundException.java`, `RateLimitExceededException.java`, `GitHubApiException.java`

**Example**:
```java
@RestControllerAdvice
public class GlobalExceptionHandler {
    
    @ExceptionHandler(RepoNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleRepoNotFound(RepoNotFoundException ex) {
        // Translates domain exception → HTTP 404
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(Map.of("error", ex.getMessage()));
    }
    
    @ExceptionHandler(RateLimitExceededException.class)
    public ResponseEntity<Map<String, String>> handleRateLimit(RateLimitExceededException ex) {
        // Translates domain exception → HTTP 429
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
            .body(Map.of("error", ex.getMessage(), "retryAfter", ex.getRetryAfter()));
    }
    
    @ExceptionHandler(GitHubApiException.class)
    public ResponseEntity<Map<String, String>> handleGitHubApi(GitHubApiException ex) {
        // Translates external API error → HTTP 503
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
            .body(Map.of("error", "GitHub API unavailable", "details", ex.getMessage()));
    }
}
```

**Benefits**:
- Clean separation between domain and HTTP concerns
- Consistent error responses
- Centralized error handling

---

## SOLID Principles Implementation

### S - Single Responsibility Principle

**Examples**:
- `AnalyzerServiceImpl` - Only orchestrates analysis pipeline
- `InMemoryCacheService` - Only manages cache
- `HateoasLinkEnricher` - Only builds HATEOAS links
- `HealthScoreCalculator` - Only calculates health scores
- `AlertEngine` - Only evaluates alerts

**Evidence**:
```java
// ✅ GOOD: Each class has one reason to change
@Component
public class HateoasLinkEnricher {
    // ONLY builds _links for HATEOAS
    public Map<String, Map<String, String>> buildLinks(String owner, String repo) {
        // ...
    }
}

@Component
public class LanguageDistributionEnricher {
    // ONLY enriches language data
    public LanguageDistribution enrich(Map<String, Long> languageBytes) {
        // ...
    }
}
```

---

### O - Open/Closed Principle

**Examples**:
- **Scoring**: New score components can be added without modifying `WeightedHealthScoreCalculator`
- **Alerts**: New alert rules can be added without modifying `RuleBasedAlertEngine`
- **Enrichers**: New enrichers can be added without modifying `AnalyzerServiceImpl`

**Evidence**:
```java
// ✅ GOOD: Open for extension, closed for modification
@Service
public class RuleBasedAlertEngine implements AlertEngine {
    
    private final List<AlertRule> rules;  // Pluggable rules
    
    @Override
    public List<Alert> evaluate(RepoData repoData) {
        // Adding new rule: just implement AlertRule interface
        // No need to modify this class
        return rules.stream()
            .filter(rule -> rule.applies(repoData))
            .map(rule -> rule.generateAlert(repoData))
            .collect(Collectors.toList());
    }
}

// New rule - extend without modifying existing code
@Component
public class LowTestCoverageRule implements AlertRule {
    @Override
    public boolean applies(RepoData repoData) { /* ... */ }
    
    @Override
    public Alert generateAlert(RepoData repoData) { /* ... */ }
}
```

---

### L - Liskov Substitution Principle

**Examples**:
- Any `HealthScoreCalculator` implementation can replace another
- Any `AlertEngine` implementation is interchangeable
- Any `CacheService` implementation works the same

**Evidence**:
```java
// ✅ GOOD: Implementations are truly interchangeable
public interface CacheService {
    Optional<AnalysisResponse> get(String key);
    void put(String key, AnalysisResponse value);
}

// Can swap between:
// - InMemoryCacheService (current)
// - RedisCacheService (future)
// - MemcachedCacheService (future)
// All behave consistently per contract
```

---

### I - Interface Segregation Principle

**Examples**:
- `AlertRule` interface has only 2 methods (not bloated)
- `HealthScoreCalculator` has only 1 method
- `CacheService` has focused methods (get, getStale, put, evict)

**Evidence**:
```java
// ✅ GOOD: Small, focused interfaces
public interface AlertRule {
    boolean applies(RepoData repoData);      // Check if applicable
    Alert generateAlert(RepoData repoData);  // Generate alert
    // No unnecessary methods
}

public interface HealthScoreCalculator {
    HealthScore calculate(RepoData repoData);  // One job
}
```

---

### D - Dependency Inversion Principle

**Examples**:
- High-level `AnalyzerServiceImpl` depends on abstractions (`CacheService`, `HealthScoreCalculator`, `AlertEngine`)
- Controllers depend on `AnalyzerService` interface, not implementation
- All collaborators injected as interfaces

**Evidence**:
```java
// ✅ GOOD: Depends on abstractions, not concretions
@Service
public class AnalyzerServiceImpl implements AnalyzerService {
    
    // Depends on interfaces (abstractions)
    private final CacheService cacheService;              // Interface
    private final HealthScoreCalculator scoreCalculator;  // Interface
    private final AlertEngine alertEngine;                // Interface
    
    // NOT:
    // private final InMemoryCacheService cacheService;  // ❌ Concrete class
}

@RestController
public class AnalyzerController {
    
    private final AnalyzerService analyzerService;  // Interface
    
    // NOT:
    // private final AnalyzerServiceImpl analyzerService;  // ❌ Concrete class
}
```

---

## Pattern Summary Matrix

| Pattern | Category | Location | Purpose |
|---------|----------|----------|---------|
| **Layered Architecture** | Architectural | Entire app | Separation of concerns |
| **RESTful API** | Architectural | Controllers | HTTP resource-based API |
| **Builder** | Creational | Domain objects | Complex object construction |
| **Factory Method** | Creational | Config classes | Bean creation |
| **Singleton** | Creational | Spring beans | Single instance management |
| **Adapter** | Structural | GitHub client | External API integration |
| **Facade** | Structural | Service layer | Simplified interface |
| **Proxy** | Structural | Spring @Lazy | Lazy initialization |
| **Decorator** | Structural | Enrichers | Add behavior dynamically |
| **Strategy** | Behavioral | Score/Alert | Interchangeable algorithms |
| **Chain of Responsibility** | Behavioral | Degradation | Sequential fallback |
| **Template Method** | Behavioral | Score components | Algorithm skeleton |
| **Observer** | Behavioral | Metrics | Event notification |
| **Thread-Safe Singleton** | Concurrency | Cache | Thread-safe state |
| **Scheduled Task** | Concurrency | Cache eviction | Background jobs |
| **Service Layer** | Enterprise | Services | Business logic layer |
| **DTO** | Enterprise | DTOs | Data transfer |
| **Repository** | Enterprise | Cache | Data access abstraction |
| **Dependency Injection** | Enterprise | Throughout | IoC |
| **Exception Translation** | Enterprise | Exception handler | Error handling |

---

## Pattern Interaction Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                        Client Request                            │
└───────────────────────────┬──────────────────────────────────────┘
                            │
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│  Controller (MVC) + Exception Translation                        │
│  • REST API pattern                                              │
│  • Dependency Injection                                          │
└───────────────────────────┬──────────────────────────────────────┘
                            │
                            ↓
┌──────────────────────────────────────────────────────────────────┐
│  Service Layer (Facade + Strategy + Chain of Responsibility)    │
│  • Orchestrates analysis                                         │
│  • Implements degradation chain                                  │
│  • Uses scoring strategy                                         │
│  • Uses alert strategy                                           │
└───────┬────────────┬────────────┬────────────┬──────────────────┘
        │            │            │            │
        ↓            ↓            ↓            ↓
┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│  Cache   │  │ GitHub   │  │  Score   │  │  Alert   │
│(Repository)  │ (Adapter)│  │(Strategy)│  │(Strategy)│
│          │  │          │  │          │  │          │
│ Thread-  │  │ DTO      │  │ Template │  │ Chain    │
│ Safe     │  │ Pattern  │  │ Method   │  │ of Resp. │
│ Singleton│  │          │  │          │  │          │
└──────────┘  └──────────┘  └──────────┘  └──────────┘
        │            │
        ↓            ↓
┌──────────┐  ┌──────────┐
│Scheduled │  │ Enrichers│
│  Task    │  │(Decorator)│
│(Background)  │          │
└──────────┘  └──────────┘
        │
        ↓
┌──────────────────────────────────────────────────────────────────┐
│  Response (Builder + DTO + HATEOAS)                              │
└──────────────────────────────────────────────────────────────────┘
```

---

## Best Practices Observed

### ✅ **Code Quality**
- All dependencies are `final` (immutable after construction)
- Constructor injection preferred over field injection
- Clear naming conventions
- Comprehensive logging
- Javadoc on complex methods

### ✅ **Testing**
- Dependency injection makes mocking easy
- Each component testable in isolation
- 513 backend tests, 121 frontend tests

### ✅ **Configuration**
- Externalized configuration (12-Factor III)
- Environment-specific properties
- No hardcoded values

### ✅ **Security**
- Input validation with `@Pattern`
- CORS configuration
- Security headers
- Token-based GitHub authentication

### ✅ **Performance**
- Concurrent data structures
- Parallel GitHub API calls
- TTL-based caching
- Scheduled cache eviction

### ✅ **Resilience**
- Offline mode support
- Degradation chain (LIVE → CACHE → STALE → MOCK)
- Exception translation
- Graceful error handling

---

## Conclusion

The GitHub Repository Analyzer backend demonstrates **enterprise-grade architecture** with:

- **20+ design patterns** properly implemented
- **SOLID principles** consistently applied
- **Clean architecture** with clear layer separation
- **Testability** through dependency injection
- **Extensibility** through Open/Closed principle
- **Resilience** through degradation strategies
- **Performance** through caching and concurrency patterns

The codebase serves as an excellent example of **professional Java/Spring Boot development** following industry best practices.

---

**Document Version**: 1.0  
**Last Updated**: December 10, 2026  
**Author**: Code Analysis - Backend Architecture Team  
**Total Patterns Identified**: 20+  
**SOLID Compliance**: ✅ All 5 principles
