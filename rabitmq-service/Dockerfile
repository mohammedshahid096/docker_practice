FROM rabbitmq:4.2-management
COPY src/services/rabbitmq/rabbitmq_delayed_message_exchange-4.2.0.ez /opt/rabbitmq/plugins/
RUN rabbitmq-plugins enable rabbitmq_delayed_message_exchange