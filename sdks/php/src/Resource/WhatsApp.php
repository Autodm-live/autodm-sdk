<?php

declare(strict_types=1);

namespace AutoDM\Resource;

use AutoDM\Internal\Transport;

final class WhatsApp
{
    public readonly WhatsAppAccounts $accounts;
    public readonly WhatsAppTemplates $templates;
    public readonly WhatsAppFlows $flows;
    public readonly WhatsAppContacts $contacts;
    public readonly WhatsAppMessages $messages;

    /** @internal */
    public function __construct(Transport $transport)
    {
        $this->accounts = new WhatsAppAccounts($transport);
        $this->templates = new WhatsAppTemplates($transport);
        $this->flows = new WhatsAppFlows($transport);
        $this->contacts = new WhatsAppContacts($transport);
        $this->messages = new WhatsAppMessages($transport);
    }
}
